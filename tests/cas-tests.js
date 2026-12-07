import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { prepareCasLines, renderSolvedEquation } from '../src/js/calc/cas.js'

describe('CAS input', () => {
  it('solves a one-variable equation and supports asking for the saved variable', () => {
    const prepared = prepareCasLines(['x+1=5', 'what is x'])

    assert.deepStrictEqual(prepared.lines, ['x = 4', 'x'])
    assert.deepStrictEqual([...prepared.solvedLines], [[0, '4']])
    assert.strictEqual(renderSolvedEquation(prepared.solvedLines.get(0)), '<span class="answer" data-answer="4=4">4=4</span>')
  })

  it('solves other single-variable linear equations', () => {
    const prepared = prepareCasLines(['2 * y - 6 = 0'])
    assert.deepStrictEqual(prepared.lines, ['y = 3'])
  })

  it('leaves normal assignments, plots, and equations with multiple unknowns unchanged', () => {
    const lines = ['x = 5', 'f(x) = x^2', 'x + y = 10']
    assert.deepStrictEqual(prepareCasLines(lines).lines, lines)
  })
})
