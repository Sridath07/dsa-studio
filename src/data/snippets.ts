import { Language } from '../types';

export interface CodeSnippet {
  label: string;
  description: string;
  code: Partial<Record<Language, string>>;
}

export const DSA_SNIPPETS: CodeSnippet[] = [
  {
    label: 'Fast I/O (Read Array)',
    description: 'Read n and an array of integers from stdin',
    code: {
      python: `import sys
data = list(map(int, sys.stdin.read().split()))
n = data[0]
arr = data[1:1 + n]
`,
      javascript: `const fs = require('fs');
const data = fs.readFileSync(0, 'utf8').trim().split(/\\s+/).map(Number);
const n = data[0];
const arr = data.slice(1, 1 + n);
`,
      cpp: `int n;
cin >> n;
vector<int> arr(n);
for (int i = 0; i < n; i++) cin >> arr[i];
`,
      java: `int n = sc.nextInt();
int[] arr = new int[n];
for (int i = 0; i < n; i++) arr[i] = sc.nextInt();
`,
    },
  },
  {
    label: 'Binary Search',
    description: 'Standard O(log n) binary search template',
    code: {
      python: `def binary_search(nums, target):
    lo, hi = 0, len(nums) - 1
    while lo <= hi:
        mid = lo + (hi - lo) // 2
        if nums[mid] == target:
            return mid
        elif nums[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1
`,
      javascript: `function binarySearch(nums, target) {
  let lo = 0, hi = nums.length - 1;
  while (lo <= hi) {
    const mid = lo + ((hi - lo) >> 1);
    if (nums[mid] === target) return mid;
    if (nums[mid] < target) lo = mid + 1;
    else hi = mid - 1;
  }
  return -1;
}
`,
      cpp: `int binarySearch(vector<int>& nums, int target) {
    int lo = 0, hi = (int)nums.size() - 1;
    while (lo <= hi) {
        int mid = lo + (hi - lo) / 2;
        if (nums[mid] == target) return mid;
        if (nums[mid] < target) lo = mid + 1;
        else hi = mid - 1;
    }
    return -1;
}
`,
      java: `static int binarySearch(int[] nums, int target) {
    int lo = 0, hi = nums.length - 1;
    while (lo <= hi) {
        int mid = lo + (hi - lo) / 2;
        if (nums[mid] == target) return mid;
        if (nums[mid] < target) lo = mid + 1;
        else hi = mid - 1;
    }
    return -1;
}
`,
    },
  },
  {
    label: 'BFS (Graph / Grid)',
    description: 'Breadth-First Search using a queue',
    code: {
      python: `from collections import deque

def bfs(start, adj):
    visited = {start}
    q = deque([start])
    while q:
        node = q.popleft()
        for nei in adj[node]:
            if nei not in visited:
                visited.add(nei)
                q.append(nei)
`,
      javascript: `function bfs(start, adj) {
  const visited = new Set([start]);
  const q = [start];
  let head = 0;
  while (head < q.length) {
    const node = q[head++];
    for (const nei of adj[node]) {
      if (!visited.has(nei)) {
        visited.add(nei);
        q.push(nei);
      }
    }
  }
}
`,
      cpp: `void bfs(int start, vector<vector<int>>& adj, vector<bool>& vis) {
    queue<int> q;
    vis[start] = true;
    q.push(start);
    while (!q.empty()) {
        int node = q.front(); q.pop();
        for (int nei : adj[node]) {
            if (!vis[nei]) {
                vis[nei] = true;
                q.push(nei);
            }
        }
    }
}
`,
    },
  },
  {
    label: 'Sliding Window',
    description: 'Variable-size sliding window template',
    code: {
      python: `left = 0
best = 0
for right in range(len(nums)):
    # expand window with nums[right]
    while False:  # shrink condition
        # remove nums[left]
        left += 1
    best = max(best, right - left + 1)
`,
      javascript: `let left = 0, best = 0;
for (let right = 0; right < nums.length; right++) {
  // expand window with nums[right]
  while (false /* shrink condition */) {
    // remove nums[left]
    left++;
  }
  best = Math.max(best, right - left + 1);
}
`,
      cpp: `int left = 0, best = 0;
for (int right = 0; right < (int)nums.size(); right++) {
    // expand window with nums[right]
    while (false /* shrink condition */) {
        // remove nums[left]
        left++;
    }
    best = max(best, right - left + 1);
}
`,
    },
  },
];
