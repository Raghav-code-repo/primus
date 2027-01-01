/**
 * Word-level diff utility.
 *
 * Splits both texts into word tokens, computes a longest-common-subsequence
 * alignment, and classifies each token as inserted, deleted, or equal.
 * No external dependencies are used.
 */

import type { JSX } from 'react'

interface DiffToken {
  value: string
  type: 'equal' | 'inserted' | 'deleted'
}

function tokenize(text: string): string[] {
  return text.split(/(\s+|[.,;:!?()[\]{}]+)/).filter((t) => t.length > 0)
}

export function diffWords(oldText: string, newText: string): DiffToken[] {
  const a = tokenize(oldText)
  const b = tokenize(newText)

  const n = a.length
  const m = b.length

  // DP table for LCS lengths. Allocate (n+1) x (m+1) and fill with 0.
  const dp: number[][] = []
  for (let i = 0; i <= n; i++) {
    const row: number[] = []
    for (let j = 0; j <= m; j++) {
      row[j] = 0
    }
    dp.push(row)
  }

  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      if (a[i - 1]! === b[j - 1]!) {
        dp[i]![j] = dp[i - 1]![j - 1]! + 1
      } else {
        const up = dp[i - 1]![j]!
        const left = dp[i]![j - 1]!
        dp[i]![j] = up >= left ? up : left
      }
    }
  }

  // Backtrack to build the diff.
  const result: DiffToken[] = []
  let i = n
  let j = m

  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && a[i - 1]! === b[j - 1]!) {
      result.unshift({ value: a[i - 1]!, type: 'equal' })
      i--
      j--
    } else if (j > 0 && (i === 0 || dp[i]![j - 1]! >= dp[i - 1]![j]!)) {
      result.unshift({ value: b[j - 1]!, type: 'inserted' })
      j--
    } else if (i > 0) {
      result.unshift({ value: a[i - 1]!, type: 'deleted' })
      i--
    }
  }

  return result
}

export function renderDiff(tokens: DiffToken[]): JSX.Element {
  return (
    <span className="diff">
      {tokens.map((token, index) => {
        switch (token.type) {
          case 'inserted':
            return (
              <span key={index} className="diff__inserted">
                {token.value}
              </span>
            )
          case 'deleted':
            return (
              <span key={index} className="diff__deleted">
                {token.value}
              </span>
            )
          default:
            return <span key={index}>{token.value}</span>
        }
      })}
    </span>
  )
}
