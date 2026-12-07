import nerdamer from 'nerdamer-prime'

const VARIABLE_REGEX = /^[\p{L}_$][\p{L}\p{M}\w$]*$/u
const RESERVED_VARIABLES = new Set(['e', 'i', 'pi', 'infinity', 'nan'])
const EQUATION_SEPARATOR = /(?<![<>=!])=(?!=)/

/**
 * Prepares calculator lines for lightweight CAS commands supported by the worker.
 * Equations with exactly one unknown are converted into ordinary calculator
 * assignments, so the solved value is saved in the current page's math scope.
 * @param {string[]} lines Source lines.
 * @returns {{ lines: string[], solvedLines: Map<number, string> }}
 */
export function prepareCasLines(lines) {
  const solvedLines = new Map()
  const preparedLines = lines.map((sourceLine, index) => {
    const line = sourceLine.trim()
    const question = line.match(/^what\s+is\s+([\p{L}_$][\p{L}\p{M}\w$]*)\??$/iu)

    if (question) {
      return question[1]
    }

    const separators = [...line.matchAll(new RegExp(EQUATION_SEPARATOR.source, 'gu'))]

    if (separators.length !== 1 || /^\s*[\p{L}_$][\p{L}\p{M}\w$]*\s*=/u.test(line)) {
      return sourceLine
    }

    const [left, right] = line.split(EQUATION_SEPARATOR).map((part) => part.trim())

    if (!left || !right || /^\s*[\p{L}_$][\p{L}\p{M}\w$]*\s*\(/u.test(left)) {
      return sourceLine
    }

    try {
      const variables = nerdamer(`(${left})-(${right})`)
        .variables()
        .filter((name) => VARIABLE_REGEX.test(name) && !RESERVED_VARIABLES.has(name.toLowerCase()))

      if (variables.length !== 1) {
        return sourceLine
      }

      const variable = variables[0]
      const solution = nerdamer(`(${left})-(${right})`).solveFor(variable).toString()
      if (!solution || solution === 'undefined') return sourceLine

      solvedLines.set(index, solution)
      return `${variable} = ${solution}`
    } catch {
      // Leave equations that CAS cannot solve to the normal expression evaluator.
      return sourceLine
    }
  })

  return { lines: preparedLines, solvedLines }
}

/**
 * Displays a solved equation as the requested solution check (for example 4=4).
 * @param {string} solution Solved expression.
 * @returns {string} Safe answer markup.
 */
export function renderSolvedEquation(solution) {
  const safeSolution = String(solution).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  const check = `${safeSolution}=${safeSolution}`
  const safeCheck = check.replaceAll('"', '&quot;').replaceAll("'", '&#39;')
  return `<span class="answer" data-answer="${safeCheck}">${check}</span>`
}
