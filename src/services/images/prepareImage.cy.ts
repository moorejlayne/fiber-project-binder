import { prepareImage } from './prepareImage'

const makePng = (width: number, height: number, color?: string) => {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')!
  if (color) {
    context.fillStyle = color
    context.fillRect(0, 0, width, height)
  }
  return new Promise<Blob>((resolve) => canvas.toBlob((png) => resolve(png!)))
}

/** The size of a JPEG, and the color of its first pixel. */
const inspect = async (jpeg: Blob) => {
  expect(jpeg.type).to.equal('image/jpeg')
  const image = await createImageBitmap(jpeg)
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d')!
  context.drawImage(image, 0, 0)
  return {
    size: [image.width, image.height],
    color: [...context.getImageData(0, 0, 1, 1).data.slice(0, 3)],
  }
}

const shouldBeNear = (actual: number[], expected: number[]) =>
  expected.forEach((level, channel) => expect(actual[channel]).to.be.closeTo(level, 5))

describe('prepareImage', () => {
  it('shrinks a large image to a photo and a thumbnail, keeping its shape', () => {
    cy.then(async () => {
      const prepared = await prepareImage(await makePng(3000, 4500, 'rgb(200, 100, 50)'))
      expect([prepared.width, prepared.height]).to.deep.equal([1333, 2000])
      const photo = await inspect(prepared.photo)
      expect(photo.size).to.deep.equal([1333, 2000])
      shouldBeNear(photo.color, [200, 100, 50])
      expect((await inspect(prepared.thumbnail)).size).to.deep.equal([533, 800])
    })
  })

  it('never enlarges, and shows transparent parts as white', () => {
    cy.then(async () => {
      const prepared = await prepareImage(await makePng(300, 200))
      const photo = await inspect(prepared.photo)
      expect(photo).to.deep.equal({ size: [300, 200], color: [255, 255, 255] })
      expect((await inspect(prepared.thumbnail)).size).to.deep.equal([300, 200])
    })
  })

  it('converts HEIC, which this browser cannot open', () => {
    cy.fixture('made-up-photo.heic', null).then(async (file: Uint8Array<ArrayBuffer>) => {
      const { photo } = await prepareImage(new Blob([new Uint8Array(file)]))
      const { size, color } = await inspect(photo)
      expect(size).to.deep.equal([64, 48])
      shouldBeNear(color, [218, 24, 40])
    })
  })

  it('refuses a file that is not an image', () => {
    cy.then(() =>
      prepareImage(new Blob(['Not an image'])).then(
        () => expect.fail('It was accepted'),
        (error: Error) => expect(error.message).to.contain('could not be read'),
      ),
    )
  })
})
