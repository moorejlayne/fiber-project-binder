import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  liftplanWif,
  makeSection,
  makeWif,
  redAndBlue,
  twillWif,
} from '../../../../../cypress/support/madeUpWif'
import { wifRequests } from '../../../../../cypress/support/mountApp'
import { DraftViewer } from './DraftViewer'

const oneTreadleWif = twillWif.replace('3=1,2', '3=1')

const repeat = (count: number, period: number) =>
  Array.from({ length: count }, (_line, index) => (index % period) + 1)

/** Larger than the window in both directions. */
const largeWif = makeWif(
  '[WEAVING]\nRising Shed=true',
  '[WARP]\nColor=1',
  '[WEFT]\nColor=2',
  redAndBlue,
  makeSection('THREADING', repeat(300, 4)),
  makeSection('TIEUP', ['1,2', '2,3', '3,4', '1,4']),
  makeSection('TREADLING', repeat(400, 4)),
)

const wif = { id: 'wif-id', filename: 'twill.wif', shafts: 3, treadles: 2, ends: 4, picks: 3 }

const show = (text: string) => {
  cy.viewport(1100, 800)
  cy.intercept('GET', wifRequests, { body: { wif_text: text } })
  cy.mount(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <DraftViewer wif={wif} onClose={cy.spy().as('close')} />
    </QueryClientProvider>,
  )
}

const draftArea = () => cy.get('[role=region][aria-label=Draft]')
const zoomIs = (zoom: string) => cy.get('output').should('have.text', zoom)

/** Checks the color of the drawing at a point of its visible part. */
const colorIs = (left: number, top: number, color: number[]) =>
  cy.get('canvas').should(($canvas) => {
    const canvas = $canvas[0] as HTMLCanvasElement
    const { data } = canvas
      .getContext('2d')!
      .getImageData(left * devicePixelRatio, top * devicePixelRatio, 1, 1)
    // Browsers may round a tint differently.
    for (const [index, value] of color.entries()) expect(data[index]).to.be.closeTo(value, 1)
  })

const red = [255, 0, 0]
const blue = [0, 0, 255]
const ink = [43, 42, 40]
const white = [255, 255, 255]
/** Osage at 45%, over white, and in full. */
const highlighted = [228, 195, 161]
const osage = [196, 119, 46]

// In the small draft at 100%: cells are 14 pixels, the cloth starts at 34, 66 and the tie-up at 100, 6.
const cell = 14
const clothLeft = 34
const clothTop = 66
const rightLeft = 100
const shaftsTop = 6
const middleOf = (start: number, index: number) => start + (index + 0.5) * cell

describe('DraftViewer', () => {
  it('draws the four parts, with end 1 at the right', () => {
    show(oneTreadleWif)
    cy.contains('dialog h2', 'twill.wif').should('be.visible')
    cy.get('dialog').should('contain', '3 shafts · 2 treadles · 4 ends · 3 picks')
    zoomIs('100%')
    // Threading: end 1 is on shaft 1.
    colorIs(middleOf(clothLeft, 3), middleOf(shaftsTop, 2), ink)
    colorIs(middleOf(clothLeft, 3), middleOf(shaftsTop, 1), white)
    // Pick 1 lifts shafts 1 and 2, so end 3 stays down.
    colorIs(middleOf(clothLeft, 3), middleOf(clothTop, 0), red)
    colorIs(middleOf(clothLeft, 1), middleOf(clothTop, 0), blue)
    // Treadle 1 is tied to shaft 1, and pressed first.
    colorIs(middleOf(rightLeft, 0), middleOf(shaftsTop, 2), ink)
    colorIs(middleOf(rightLeft, 0), middleOf(clothTop, 0), ink)
    colorIs(middleOf(rightLeft, 1), middleOf(clothTop, 0), white)
  })

  it('flips the tie-up for a sinking shed, and keeps the cloth', () => {
    show(oneTreadleWif)
    cy.contains('button', 'Rising shed').should('have.attr', 'aria-pressed', 'true')
    cy.contains('button', 'Sinking shed').click()
    colorIs(middleOf(rightLeft, 0), middleOf(shaftsTop, 2), white)
    colorIs(middleOf(rightLeft, 0), middleOf(shaftsTop, 0), ink)
    colorIs(middleOf(clothLeft, 3), middleOf(clothTop, 0), red)
    // The liftplan marks shafts 1 and 2 for pick 1, and has no tie-up.
    cy.contains('button', 'Liftplan').click()
    colorIs(middleOf(rightLeft, 1), middleOf(clothTop, 0), ink)
    colorIs(middleOf(rightLeft, 2), middleOf(clothTop, 0), white)
    colorIs(middleOf(clothLeft, 3), middleOf(clothTop, 0), red)
    cy.contains('exactly one treadle').should('not.exist')
  })

  it('offers no other shed when picks press two treadles, and no choice for a liftplan', () => {
    show(twillWif)
    cy.contains('button', 'Liftplan').should('be.visible')
    cy.contains('button', 'Sinking shed').should('not.exist')
    cy.contains('exactly one treadle').should('be.visible')
    show(liftplanWif)
    zoomIs('100%')
    cy.contains('button', 'Liftplan').should('not.exist')
    cy.contains('exactly one treadle').should('not.exist')
  })

  it('names and highlights what the pointer is over', () => {
    show(oneTreadleWif)
    zoomIs('100%')
    draftArea().trigger('pointermove', middleOf(clothLeft, 3), middleOf(clothTop, 1))
    cy.contains('End 1 · Pick 2 · Shaft 1 · Treadle 2').should('be.visible')
    // The column of the end is tinted in the threading, and has a border in the cloth.
    colorIs(middleOf(clothLeft, 3), middleOf(shaftsTop, 0), highlighted)
    colorIs(middleOf(clothLeft, 3), middleOf(clothTop, 0), red)
    colorIs(clothLeft + 3 * cell - 1, middleOf(clothTop, 0), osage)
    // The row of the pick in the treadling, and of the shaft in the threading.
    colorIs(middleOf(rightLeft, 0), middleOf(clothTop, 1), highlighted)
    colorIs(middleOf(clothLeft, 0), middleOf(shaftsTop, 2), highlighted)
    // The cell itself keeps its color, inside a border.
    colorIs(middleOf(clothLeft, 3), middleOf(clothTop, 1), blue)
    colorIs(clothLeft + 3 * cell - 1, middleOf(clothTop, 1), ink)

    draftArea().trigger('pointermove', middleOf(clothLeft, 3), middleOf(shaftsTop, 0))
    cy.contains('End 1 · Shaft 3').should('be.visible')
    colorIs(middleOf(clothLeft, 3), middleOf(clothTop, 0), red)
    colorIs(clothLeft + 3 * cell - 1, middleOf(clothTop, 0), osage)
    colorIs(middleOf(rightLeft, 0), shaftsTop - 1, osage)
    draftArea().trigger('pointermove', middleOf(rightLeft, 0), middleOf(clothTop, 1))
    cy.contains('Pick 2 · Treadle 1').should('be.visible')
    colorIs(rightLeft - 1, middleOf(shaftsTop, 0), osage)
    draftArea().trigger('pointerout')
    cy.contains('Pick 2').should('not.exist')
  })

  it('names and highlights a cell that was tapped, until another tap', () => {
    show(oneTreadleWif)
    zoomIs('100%')
    const finger = { pointerType: 'touch' }
    // Scrolling with a finger points at nothing.
    draftArea().trigger('pointermove', middleOf(clothLeft, 3), middleOf(clothTop, 1), finger)
    cy.contains('Pick 2').should('not.exist')
    draftArea().trigger('click', middleOf(clothLeft, 3), middleOf(clothTop, 1))
    cy.contains('End 1 · Pick 2 · Shaft 1 · Treadle 2').should('be.visible')
    draftArea().trigger('pointerout', finger)
    cy.contains('Pick 2').should('be.visible')
    draftArea().trigger('click', 2, 2)
    cy.contains('Pick 2').should('not.exist')
  })

  it('names several treadles', () => {
    show(twillWif)
    zoomIs('100%')
    draftArea().trigger('pointermove', middleOf(clothLeft, 3), middleOf(clothTop, 2))
    cy.contains('Treadles 1, 2').should('be.visible')
  })

  it('starts at end 1 and pick 1, and scrolls by dragging', () => {
    show(largeWif)
    draftArea().should(($area) => {
      expect($area[0]!.scrollLeft).to.be.greaterThan(1000)
      expect($area[0]!.scrollTop).to.equal(0)
    })
    draftArea().then(($area) => {
      const { scrollLeft } = $area[0]!
      const pointer = { pointerId: 1, pointerType: 'mouse', button: 0 }
      // A script cannot capture a pointer that does not exist.
      $area[0]!.setPointerCapture = cy.stub().as('capture')
      cy.get('canvas').trigger('pointerdown', { ...pointer, clientX: 500, clientY: 400 })
      cy.get('canvas').trigger('pointermove', { ...pointer, clientX: 600, clientY: 300 })
      cy.get('@capture').should('have.been.calledOnce')
      draftArea().should(() => {
        expect($area[0]!.scrollLeft).to.equal(scrollLeft - 100)
        expect($area[0]!.scrollTop).to.equal(100)
      })
      draftArea().trigger('lostpointercapture')
      cy.get('canvas').trigger('pointermove', { ...pointer, clientX: 700, clientY: 300 })
      draftArea().should(() => expect($area[0]!.scrollLeft).to.equal(scrollLeft - 100))
      // A finger, another button and the scroll bars are left to the browser.
      cy.get('canvas').trigger('pointerdown', { ...pointer, pointerType: 'touch' })
      cy.get('canvas').trigger('pointerdown', { ...pointer, button: 2 })
      draftArea().trigger('pointerdown', { ...pointer, force: true })
      cy.get('@capture').should('have.been.calledOnce')
    })
  })

  it('zooms with buttons, to between what fits and 300%', () => {
    show(largeWif)
    zoomIs('100%')
    cy.get('button[aria-label="Zoom in"]').click()
    zoomIs('125%')
    for (let press = 0; press < 8; press += 1) cy.get('button[aria-label="Zoom in"]').click()
    zoomIs('300%')
    cy.contains('button', 'Fit width').click()
    draftArea().should(($area) => {
      expect($area[0]!.scrollWidth).to.equal($area[0]!.clientWidth)
    })
    cy.get('button[aria-label="Zoom out"]').click()
    draftArea().should(($area) => {
      expect($area[0]!.scrollWidth).to.equal($area[0]!.clientWidth)
    })
  })

  it('zooms with a pinch, around the pointer', () => {
    show(largeWif)
    zoomIs('100%')
    draftArea().trigger('pointermove', 300, 300)
    cy.contains(/^End \d+ · Pick \d+/)
      .invoke('text')
      .then((place) => {
        draftArea().trigger('wheel', 300, 300, { ctrlKey: true, deltaY: -20 })
        zoomIs('120%')
        draftArea().trigger('pointermove', 301, 301)
        cy.contains(place).should('be.visible')
      })
    // Without Ctrl it scrolls, which is left to the browser.
    draftArea().trigger('wheel', 300, 300, { deltaY: -20 })
    zoomIs('120%')
  })

  it('zooms with two fingers, and moves with them', () => {
    show(largeWif)
    zoomIs('100%')
    /** Two fingers, one above the other. */
    const touch = (type: string, top: number, bottom: number, cancelable = true) =>
      draftArea().then(($area) => {
        const area = $area[0]!
        const corner = area.getBoundingClientRect()
        const touches = [top, bottom].map(
          (distance, identifier) =>
            new Touch({
              identifier,
              target: area,
              clientX: corner.left + 300,
              clientY: corner.top + distance,
            }),
        )
        const event = new TouchEvent(type, {
          touches: type === 'touchend' ? touches.slice(1) : touches,
          bubbles: true,
          cancelable,
        })
        area.dispatchEvent(event)
        expect(event.defaultPrevented).to.equal(cancelable && type !== 'touchend')
      })
    touch('touchstart', 250, 350)
    touch('touchmove', 200, 400)
    zoomIs('200%')
    let scrollTop = 0
    draftArea().then(($area) => {
      scrollTop = $area[0]!.scrollTop
    })
    touch('touchmove', 150, 350)
    draftArea().should(($area) => expect($area[0]!.scrollTop).to.be.closeTo(scrollTop + 50, 1))
    // The browser was already scrolling, and moves the draft by itself.
    touch('touchmove', 100, 300, false)
    draftArea().should(($area) => expect($area[0]!.scrollTop).to.be.closeTo(scrollTop + 50, 1))
    touch('touchend', 100, 300)
    draftArea().then(($area) => {
      $area[0]!.dispatchEvent(new TouchEvent('touchmove', { bubbles: true, cancelable: true }))
    })
    zoomIs('200%')
  })

  it('lists what is wrong with a file, and still draws the rest', () => {
    show(makeWif(makeSection('THREADING', [1, 2])))
    cy.contains('li', 'no treadling or liftplan').should('be.visible')
    cy.get('canvas').should('be.visible')
  })

  it('says when the draft cannot be loaded, and closes', () => {
    show('')
    cy.contains('[role=alert]', 'could not be loaded').should('not.exist')
    cy.intercept('GET', wifRequests, { statusCode: 500, body: {} })
    cy.mount(
      <QueryClientProvider
        client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
      >
        <DraftViewer wif={wif} onClose={cy.spy().as('close')} />
      </QueryClientProvider>,
    )
    cy.contains('[role=alert]', 'could not be loaded', { timeout: 10_000 }).should('be.visible')
    cy.contains('button', 'Close').click()
    cy.get('@close').should('have.been.calledOnce')
  })
})
