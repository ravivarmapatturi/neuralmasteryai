# Review C: disciplines fact-check

- v2:distributed-systems:how-would-you-design-a-url-shortener: said 100M URLs need about 7 base62 characters; 62^5 is about 916M, so 5 are enough. Rewrote: 62^6 is about 57 billion, 6-7 characters cover billions, 100M needs only 5. (arithmetic)
- v2:cs-fundamentals:what-is-a-b-tree-and-why-do-databases-use-it-instead-of-a-bi: "leaves are linked" is true of B+ trees, not plain B-trees. Now says most databases use the B+ tree variant with linked leaves. (https://en.wikipedia.org/wiki/B%2B_tree)
- v2:cloud-infrastructure:what-is-the-difference-between-a-container-and-a-virtual-mac: VM start time stated as "minutes", container "seconds". Changed to VMs "tens of seconds to minutes", containers "about a second or less".
- v2:performance-engineering:what-is-a-memory-leak-and-how-do-you-find-one-in-python: listed "reference cycle" as a leak cause, but CPython's gc frees unreachable cycles. Replaced with objects kept alive by lingering callbacks or closures, with a note on the gc. (https://docs.python.org/3/library/gc.html)
- v2:dsa:how-do-you-solve-interval-problems-such-as-merging-overlapping-meetings: overlap test "starts before the previous one ends" missed touching intervals. Changed to "starts at or before the end of the previous one".

Checked: 198 questions in 11 files. Changed: 5 questions (answers only; no titles, keyPoints or difficulty needed changes). All files load as valid JSON.
