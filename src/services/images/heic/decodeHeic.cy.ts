import { decodeHeic } from './decodeHeic'
import { convertDisplayP3ToSrgb, usesDisplayP3 } from './displayP3'

const readFixture = () =>
  cy
    .fixture('made-up-photo.heic', null)
    .then((file: Uint8Array) => new Uint8Array(file).buffer as ArrayBuffer)

/** The levels of one pixel. JPEG and HEIC change them a little. */
const shouldBeNear = (actual: ArrayLike<number>, expected: number[]) =>
  expected.forEach((level, channel) => expect(actual[channel]).to.be.closeTo(level, 4))

describe('decodeHeic', () => {
  it('reads the pixels, converting the colors of iPhone photos', () => {
    // The left half is stored as 200, 50, 50 in Display P3, and the right half as 40, 90, 160.
    readFixture()
      .then(decodeHeic)
      .then(({ width, height, data }) => {
        expect([width, height]).to.deep.equal([64, 48])
        shouldBeNear(data.slice(0, 4), [218, 24, 40, 255])
        shouldBeNear(data.slice(63 * 4, 64 * 4), [10, 91, 165, 255])
      })
  })

  it('leaves other colors alone', () => {
    readFixture().then((file) => {
      // The same photo, with another name for its color profile.
      const bytes = new Uint8Array(file)
      const nameStart = new TextDecoder('latin1').decode(file).indexOf('D\0i\0s\0p\0l\0a\0y')
      bytes[nameStart] = 'X'.charCodeAt(0)
      cy.wrap(decodeHeic(file)).then((image) =>
        shouldBeNear((image as unknown as ImageData).data.slice(0, 4), [200, 50, 50, 255]),
      )
    })
  })

  it('refuses a file that is not a photo', () => {
    const file = new TextEncoder().encode('Not a photo').buffer as ArrayBuffer
    cy.then(() =>
      decodeHeic(file).then(
        () => expect.fail('It was read'),
        (error: Error) => expect(error.message).to.contain('no image'),
      ),
    )
  })
})

describe('Display P3', () => {
  it('keeps grays, and turns colors outside sRGB into the nearest inside it', () => {
    const pixels = new Uint8ClampedArray([
      0, 0, 0, 255, 128, 128, 128, 0, 255, 255, 255, 9, 0, 255, 0, 255,
    ])
    convertDisplayP3ToSrgb(pixels)
    expect([...pixels]).to.deep.equal([
      0, 0, 0, 255, 128, 128, 128, 0, 255, 255, 255, 9, 0, 255, 0, 255,
    ])
  })

  it('is found by its name, in either way of writing it', () => {
    const toFile = (text: string) => new TextEncoder().encode(text).buffer as ArrayBuffer
    expect(usesDisplayP3(toFile('..Display P3..'))).to.equal(true)
    expect(usesDisplayP3(toFile(`\0${[...'Display P3'].join('\0')}`))).to.equal(true)
    expect(usesDisplayP3(toFile('sRGB'))).to.equal(false)
  })
})
