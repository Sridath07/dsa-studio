import { Language, ProblemDetail, SheetItem } from '../types';
import rawFetched from './fetched_problems.json';

type FetchedEntry = {
  description: string;
  examples: { input: string; output: string; explanation?: string }[];
  constraints: string[];
  hints: string[];
};

const FETCHED_PROBLEMS = rawFetched as Record<string, FetchedEntry>;

export const DEFAULT_STARTER_CODE: Record<Language, string> = {
  python: `def solve():
    # Write your solution here
    pass


if __name__ == "__main__":
    solve()
`,
  javascript: `function solve() {
  // Write your solution here
}

solve();
`,
  cpp: `#include <bits/stdc++.h>
using namespace std;

int main() {
    // Write your solution here
    return 0;
}
`,
  java: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        // Write your solution here
    }
}
`,
};

export const PROBLEM_BANK: Record<number, ProblemDetail> = {
  // Step 1: Pattern 1
  401: {
    description:
      'Given an integer `n`, print a solid square pattern of asterisks (`*`) of size `n x n`. Each row should contain `n` asterisks separated by a single space (or no trailing space).',
    inputFormat: 'A single integer `n` (1 <= n <= 50).',
    outputFormat: 'Print `n` lines, each containing `n` `*` characters separated by spaces.',
    constraints: ['1 <= n <= 50'],
    examples: [
      {
        input: '3',
        output: '* * *\n* * *\n* * *',
        explanation: 'A 3x3 grid of asterisks.',
      },
      {
        input: '2',
        output: '* *\n* *',
      },
    ],
    testCases: [
      { id: 'tc-1', input: '3', expectedOutput: '* * *\n* * *\n* * *' },
      { id: 'tc-2', input: '2', expectedOutput: '* *\n* *' },
      { id: 'tc-3', input: '1', expectedOutput: '*' },
    ],
    starterCode: {
      python: `n = int(input().strip())\nfor _ in range(n):\n    print(" ".join(["*"] * n))\n`,
      javascript: `const fs = require('fs');\nconst n = parseInt(fs.readFileSync(0, 'utf8').trim(), 10);\nfor (let i = 0; i < n; i++) {\n  console.log(Array(n).fill('*').join(' '));\n}\n`,
      cpp: `#include <iostream>\nusing namespace std;\nint main() {\n    int n;\n    if (!(cin >> n)) return 0;\n    for (int i = 0; i < n; i++) {\n        for (int j = 0; j < n; j++) {\n            cout << (j ? " " : "") << "*";\n        }\n        cout << "\\n";\n    }\n    return 0;\n}\n`,
    },
    hints: ['Use two nested loops: outer loop from 0 to n-1 for rows, inner loop from 0 to n-1 for columns.'],
    approach: 'Iterate `n` times for rows and print `n` space-separated `*` characters per row.',
    timeComplexity: 'O(n^2)',
    spaceComplexity: 'O(1)',
  },

  // Step 2: Selection Sort
  947: {
    description:
      'Given an array of `n` integers, sort the array in non-decreasing order using the **Selection Sort** algorithm and print the sorted elements separated by spaces.',
    inputFormat: 'First line contains `n`. Second line contains `n` space-separated integers.',
    outputFormat: 'Print the sorted array as space-separated integers on a single line.',
    constraints: ['1 <= n <= 10^3', '-10^5 <= nums[i] <= 10^5'],
    examples: [
      {
        input: '5\n64 25 12 22 11',
        output: '11 12 22 25 64',
        explanation: 'Repeatedly select the minimum element from the unsorted part and place it at the beginning.',
      },
      {
        input: '4\n4 3 2 1',
        output: '1 2 3 4',
      },
    ],
    testCases: [
      { id: 'tc-1', input: '5\n64 25 12 22 11', expectedOutput: '11 12 22 25 64' },
      { id: 'tc-2', input: '4\n4 3 2 1', expectedOutput: '1 2 3 4' },
      { id: 'tc-3', input: '1\n42', expectedOutput: '42' },
    ],
    starterCode: {
      python: `import sys\n\ndef selection_sort(arr):\n    n = len(arr)\n    for i in range(n):\n        min_idx = i\n        for j in range(i + 1, n):\n            if arr[j] < arr[min_idx]:\n                min_idx = j\n        arr[i], arr[min_idx] = arr[min_idx], arr[i]\n    return arr\n\ndata = list(map(int, sys.stdin.read().split()))\nif data:\n    n = data[0]\n    arr = data[1:1+n]\n    print(" ".join(map(str, selection_sort(arr))))\n`,
      javascript: `const fs = require('fs');\nconst data = fs.readFileSync(0, 'utf8').trim().split(/\\s+/).map(Number);\nif (data.length) {\n  const n = data[0];\n  const arr = data.slice(1, 1 + n);\n  for (let i = 0; i < n; i++) {\n    let minIdx = i;\n    for (let j = i + 1; j < n; j++) {\n      if (arr[j] < arr[minIdx]) minIdx = j;\n    }\n    [arr[i], arr[minIdx]] = [arr[minIdx], arr[i]];\n  }\n  console.log(arr.join(' '));\n}\n`,
    },
    hints: ['In each pass `i` from `0` to `n-2`, find the smallest element in `arr[i..n-1]` and swap it with `arr[i]`.'],
    approach: 'Maintain a sorted prefix and repeatedly select the minimum element from the remaining unsorted suffix.',
    timeComplexity: 'O(n^2)',
    spaceComplexity: 'O(1)',
  },

  // Step 3: Linear Search
  41: {
    description:
      'Given an array of integers `nums` and an integer `target`, find the **0-based index** of the first occurrence of `target` in `nums`. If `target` is not present, print `-1`.',
    inputFormat: 'First line: `n` and `target`. Second line: `n` space-separated integers.',
    outputFormat: 'A single integer representing the 0-based index, or `-1` if not found.',
    constraints: ['1 <= n <= 10^5', '-10^9 <= nums[i], target <= 10^9'],
    examples: [
      {
        input: '5 3\n1 2 3 4 5',
        output: '2',
        explanation: '3 is located at index 2 (0-based).',
      },
      {
        input: '4 9\n10 20 30 40',
        output: '-1',
      },
    ],
    testCases: [
      { id: 'tc-1', input: '5 3\n1 2 3 4 5', expectedOutput: '2' },
      { id: 'tc-2', input: '4 9\n10 20 30 40', expectedOutput: '-1' },
      { id: 'tc-3', input: '5 1\n1 1 2 3 4', expectedOutput: '0' },
    ],
    starterCode: {
      python: `import sys\ndata = list(map(int, sys.stdin.read().split()))\nif data:\n    n, target = data[0], data[1]\n    nums = data[2:2+n]\n    ans = -1\n    for i, x in enumerate(nums):\n        if x == target:\n            ans = i\n            break\n    print(ans)\n`,
      javascript: `const fs = require('fs');\nconst data = fs.readFileSync(0, 'utf8').trim().split(/\\s+/).map(Number);\nif (data.length) {\n  const [n, target] = data;\n  const nums = data.slice(2, 2 + n);\n  console.log(nums.indexOf(target));\n}\n`,
    },
    hints: ['Scan the array from left to right and return immediately upon finding `target`.'],
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(1)',
  },

  // Step 4: Longest Consecutive Sequence in an Array
  563: {
    description:
      'Given an unsorted array of integers `nums`, return the length of the **longest consecutive elements sequence**. You must write an algorithm that runs in `O(n)` time.',
    inputFormat: 'First line: `n`. Second line: `n` space-separated integers.',
    outputFormat: 'A single integer: the length of the longest consecutive sequence.',
    constraints: ['0 <= n <= 10^5', '-10^9 <= nums[i] <= 10^9'],
    examples: [
      {
        input: '6\n100 4 200 1 3 2',
        output: '4',
        explanation: 'The longest consecutive elements sequence is [1, 2, 3, 4], which has length 4.',
      },
      {
        input: '10\n0 3 7 2 5 8 4 6 0 1',
        output: '9',
      },
    ],
    testCases: [
      { id: 'tc-1', input: '6\n100 4 200 1 3 2', expectedOutput: '4' },
      { id: 'tc-2', input: '10\n0 3 7 2 5 8 4 6 0 1', expectedOutput: '9' },
      { id: 'tc-3', input: '0', expectedOutput: '0' },
    ],
    starterCode: {
      python: `import sys\n\ndef longest_consecutive(nums):\n    num_set = set(nums)\n    best = 0\n    for x in num_set:\n        if x - 1 not in num_set:\n            cur = x\n            length = 1\n            while cur + 1 in num_set:\n                cur += 1\n                length += 1\n            best = max(best, length)\n    return best\n\ndata = list(map(int, sys.stdin.read().split()))\nif data:\n    n = data[0]\n    nums = data[1:1+n]\n    print(longest_consecutive(nums))\n`,
      javascript: `const fs = require('fs');\nconst data = fs.readFileSync(0, 'utf8').trim().split(/\\s+/).filter(Boolean).map(Number);\nif (data.length) {\n  const n = data[0];\n  const nums = data.slice(1, 1 + n);\n  const set = new Set(nums);\n  let best = 0;\n  for (const x of set) {\n    if (!set.has(x - 1)) {\n      let cur = x, len = 1;\n      while (set.has(cur + 1)) { cur++; len++; }\n      best = Math.max(best, len);\n    }\n  }\n  console.log(best);\n}\n`,
    },
    hints: [
      'Insert all numbers into a HashSet.',
      'Only start counting a sequence from `x` if `x - 1` is NOT in the HashSet (meaning `x` is the start of a sequence).',
    ],
    approach: 'Use a HashSet for O(1) lookups. Each element is visited at most twice, yielding O(n) time.',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(n)',
  },

  // Step 5: Search X in sorted array (Binary Search)
  81: {
    description:
      'Given a sorted array of distinct integers `nums` (in ascending order) and an integer `target`, write a function to search `target` in `nums`. If `target` exists, print its 0-based index; otherwise print `-1`. You must write an algorithm with `O(log n)` runtime complexity.',
    inputFormat: 'First line: `n` and `target`. Second line: `n` sorted integers.',
    outputFormat: '0-based index of `target`, or `-1`.',
    constraints: ['1 <= n <= 10^5', '-10^9 <= nums[i], target <= 10^9'],
    examples: [
      {
        input: '6 9\n-1 0 3 5 9 12',
        output: '4',
        explanation: '9 exists in nums and its index is 4.',
      },
      {
        input: '6 2\n-1 0 3 5 9 12',
        output: '-1',
      },
    ],
    testCases: [
      { id: 'tc-1', input: '6 9\n-1 0 3 5 9 12', expectedOutput: '4' },
      { id: 'tc-2', input: '6 2\n-1 0 3 5 9 12', expectedOutput: '-1' },
      { id: 'tc-3', input: '1 5\n5', expectedOutput: '0' },
    ],
    starterCode: {
      python: `import sys\ndata = list(map(int, sys.stdin.read().split()))\nif data:\n    n, target = data[0], data[1]\n    nums = data[2:2+n]\n    lo, hi = 0, n - 1\n    ans = -1\n    while lo <= hi:\n        mid = lo + (hi - lo) // 2\n        if nums[mid] == target:\n            ans = mid\n            break\n        elif nums[mid] < target:\n            lo = mid + 1\n        else:\n            hi = mid - 1\n    print(ans)\n`,
      javascript: `const fs = require('fs');\nconst data = fs.readFileSync(0, 'utf8').trim().split(/\\s+/).map(Number);\nif (data.length) {\n  const [n, target] = data;\n  const nums = data.slice(2, 2 + n);\n  let lo = 0, hi = n - 1, ans = -1;\n  while (lo <= hi) {\n    const mid = lo + ((hi - lo) >> 1);\n    if (nums[mid] === target) { ans = mid; break; }\n    if (nums[mid] < target) lo = mid + 1;\n    else hi = mid - 1;\n  }\n  console.log(ans);\n}\n`,
    },
    hints: ['Use two pointers `lo = 0` and `hi = n - 1`, halving the search space on each iteration.'],
    timeComplexity: 'O(log n)',
    spaceComplexity: 'O(1)',
  },

  // Step 6: Remove Outermost Parentheses
  892: {
    description:
      'A valid parentheses string is primitive if it is nonempty and cannot be split into two nonempty valid parentheses strings. Given a valid parentheses string `s`, consider its primitive decomposition and remove the outermost parentheses of every primitive string in the decomposition.',
    inputFormat: 'A single line containing a valid parentheses string `s`.',
    outputFormat: 'Print the resulting string after removing outermost parentheses.',
    constraints: ['1 <= s.length <= 10^5', 's consists of "(" and ")" only'],
    examples: [
      {
        input: '(()())(())',
        output: '()()()',
        explanation: 'Primitive decomposition is "(()())" + "(())". Removing outer parens gives "()()" + "()".',
      },
      {
        input: '()()',
        output: '',
      },
    ],
    testCases: [
      { id: 'tc-1', input: '(()())(())', expectedOutput: '()()()' },
      { id: 'tc-2', input: '(()())(())(()(()))', expectedOutput: '()()()()(())' },
      { id: 'tc-3', input: '()()', expectedOutput: '' },
    ],
    starterCode: {
      python: `import sys\ns = sys.stdin.read().strip()\nres = []\nbalance = 0\nfor ch in s:\n    if ch == '(':\n        if balance > 0:\n            res.append(ch)\n        balance += 1\n    else:\n        balance -= 1\n        if balance > 0:\n            res.append(ch)\nprint("".join(res))\n`,
      javascript: `const fs = require('fs');\nconst s = fs.readFileSync(0, 'utf8').trim();\nlet res = '', bal = 0;\nfor (const ch of s) {\n  if (ch === '(') {\n    if (bal > 0) res += ch;\n    bal++;\n  } else {\n    bal--;\n    if (bal > 0) res += ch;\n  }\n}\nconsole.log(res);\n`,
    },
    hints: ['Track nesting depth `balance`. Only append `(` when `balance > 0` before incrementing, and `)` when `balance > 0` after decrementing.'],
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(n)',
  },

  // Step 7: Pow(x, n)
  877: {
    description:
      'Implement `pow(x, n)`, which calculates `x` raised to the power `n` ($x^n$). Print the result rounded to 5 decimal places.',
    inputFormat: 'Two values: a floating-point number `x` and an integer `n`.',
    outputFormat: 'Print $x^n$ formatted to 5 decimal places.',
    constraints: ['-100.0 < x < 100.0', '-2^31 <= n <= 2^31 - 1'],
    examples: [
      { input: '2.0 10', output: '1024.00000' },
      { input: '2.0 -2', output: '0.25000' },
    ],
    testCases: [
      { id: 'tc-1', input: '2.0 10', expectedOutput: '1024.00000' },
      { id: 'tc-2', input: '2.1 3', expectedOutput: '9.26100' },
      { id: 'tc-3', input: '2.0 -2', expectedOutput: '0.25000' },
    ],
    starterCode: {
      python: `import sys\nparts = sys.stdin.read().split()\nif parts:\n    x = float(parts[0])\n    n = int(parts[1])\n    def my_pow(base, exp):\n        if exp < 0:\n            base = 1.0 / base\n            exp = -exp\n        ans = 1.0\n        while exp > 0:\n            if exp & 1:\n                ans *= base\n            base *= base\n            exp >>= 1\n        return ans\n    print(f"{my_pow(x, n):.5f}")\n`,
      javascript: `const fs = require('fs');\nconst parts = fs.readFileSync(0, 'utf8').trim().split(/\\s+/);\nif (parts.length >= 2) {\n  let x = parseFloat(parts[0]);\n  let n = parseInt(parts[1], 10);\n  if (n < 0) { x = 1 / x; n = -n; }\n  let ans = 1;\n  while (n > 0) {\n    if (n % 2 === 1) ans *= x;\n    x *= x;\n    n = Math.floor(n / 2);\n  }\n  console.log(ans.toFixed(5));\n}\n`,
    },
    hints: ['Use binary exponentiation (squaring) to compute $x^n$ in $O(\\log |n|)$ time.'],
    timeComplexity: 'O(log |n|)',
    spaceComplexity: 'O(1)',
  },

  // Step 17: Climbing Stairs
  287: {
    description:
      'You are climbing a staircase. It takes `n` steps to reach the top. Each time you can either climb `1` or `2` steps. In how many distinct ways can you climb to the top?',
    inputFormat: 'A single integer `n` (1 <= n <= 45).',
    outputFormat: 'A single integer: number of distinct ways.',
    constraints: ['1 <= n <= 45'],
    examples: [
      { input: '2', output: '2', explanation: '1+1 or 2.' },
      { input: '3', output: '3', explanation: '1+1+1, 1+2, or 2+1.' },
    ],
    testCases: [
      { id: 'tc-1', input: '2', expectedOutput: '2' },
      { id: 'tc-2', input: '3', expectedOutput: '3' },
      { id: 'tc-3', input: '5', expectedOutput: '8' },
      { id: 'tc-4', input: '10', expectedOutput: '89' },
    ],
    starterCode: {
      python: `n = int(input().strip())\nif n <= 2:\n    print(n)\nelse:\n    a, b = 1, 2\n    for _ in range(3, n + 1):\n        a, b = b, a + b\n    print(b)\n`,
      javascript: `const fs = require('fs');\nconst n = parseInt(fs.readFileSync(0, 'utf8').trim(), 10);\nif (n <= 2) console.log(n);\nelse {\n  let a = 1, b = 2;\n  for (let i = 3; i <= n; i++) [a, b] = [b, a + b];\n  console.log(b);\n}\n`,
    },
    hints: ['Notice the recurrence: `ways(n) = ways(n-1) + ways(n-2)` (Fibonacci sequence).'],
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(1)',
  },

  // Step 20: Print all primes till N
  653: {
    description:
      'Given an integer `n`, print all prime numbers less than or equal to `n` in ascending order, separated by spaces.',
    inputFormat: 'A single integer `n` (2 <= n <= 10^5).',
    outputFormat: 'Space-separated prime numbers <= n.',
    constraints: ['2 <= n <= 10^5'],
    examples: [
      { input: '10', output: '2 3 5 7' },
      { input: '20', output: '2 3 5 7 11 13 17 19' },
    ],
    testCases: [
      { id: 'tc-1', input: '10', expectedOutput: '2 3 5 7' },
      { id: 'tc-2', input: '20', expectedOutput: '2 3 5 7 11 13 17 19' },
      { id: 'tc-3', input: '2', expectedOutput: '2' },
    ],
    starterCode: {
      python: `n = int(input().strip())\nis_prime = [True] * (n + 1)\nis_prime[0] = is_prime[1] = False\np = 2\nwhile p * p <= n:\n    if is_prime[p]:\n        for i in range(p * p, n + 1, p):\n            is_prime[i] = False\n    p += 1\nprint(" ".join(str(i) for i in range(2, n + 1) if is_prime[i]))\n`,
      javascript: `const fs = require('fs');\nconst n = parseInt(fs.readFileSync(0, 'utf8').trim(), 10);\nconst isPrime = Array(n + 1).fill(true);\nisPrime[0] = isPrime[1] = false;\nfor (let p = 2; p * p <= n; p++) {\n  if (isPrime[p]) {\n    for (let i = p * p; i <= n; i += p) isPrime[i] = false;\n  }\n}\nconst res = [];\nfor (let i = 2; i <= n; i++) if (isPrime[i]) res.push(i);\nconsole.log(res.join(' '));\n`,
    },
    hints: ['Use the Sieve of Eratosthenes for O(n log log n) time.'],
    timeComplexity: 'O(n log log n)',
    spaceComplexity: 'O(n)',
  },
};

export function getProblemDetail(item: SheetItem, stepName: string): ProblemDetail {
  if (PROBLEM_BANK[item.id]) {
    return PROBLEM_BANK[item.id];
  }

  const fetched = FETCHED_PROBLEMS[String(item.id)];
  if (fetched && fetched.description) {
    return {
      description: fetched.description,
      constraints: fetched.constraints || [],
      examples: fetched.examples || [],
      testCases: [],
      hints: fetched.hints && fetched.hints.length > 0
        ? fetched.hints
        : [
            item.patterns.length > 0
              ? `Think about how the ${item.patterns.join(' / ')} pattern applies here.`
              : `Break down the problem around ${item.sub}.`,
          ],
    };
  }

  const tagList = item.tags.length > 0 ? item.tags.join(', ') : stepName;
  const patternList = item.patterns.length > 0 ? item.patterns.join(', ') : item.sub;

  return {
    description: `Practice problem **${item.title}** from **Step ${item.step}: ${stepName}** (${item.sub}).\n\nThis problem focuses on **${tagList}**${
      item.patterns.length > 0 ? ` using the **${patternList}** pattern` : ''
    }.\n\nUse the **Editorial / Article**, **Video Solution**, or **LeetCode / GFG** links below to read the full problem statement, then write and test your solution in the code editor on the right! You can also add your own custom test cases or notes below.`,
    constraints: [
      `Topic: ${item.sub}`,
      item.diff ? `Difficulty: ${item.diff}` : 'Type: Learning / Concept',
      item.dur ? `Estimated Time: ${item.dur}` : 'Self-paced',
    ],
    examples: [
      {
        input: 'Sample input (use Custom Stdin or add Test Cases)',
        output: 'Expected output',
        explanation: 'Use the Custom Test Cases panel on the right to test your solution against any input/output.',
      },
    ],
    testCases: [],
    hints: [
      item.patterns.length > 0
        ? `Think about how the ${item.patterns.join(' / ')} pattern applies here.`
        : `Break down the problem around ${item.sub}.`,
      'Analyze the brute-force approach first, then optimize time and space complexity.',
    ],
  };
}
