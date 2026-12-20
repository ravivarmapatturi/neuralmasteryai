# Python Fundamentals — plan (2026-12-20)

Owner request: "we don't have Python important topics … variables, lists, tuples, OOP … with visualizations." Reference for topic coverage: *Learning Python*, 4th ed. (O'Reilly, 2009; Python 3.0/2.6). **It is used only as a topic outline**: all text and examples are our own, and every fact follows the **current official docs** (docs.python.org, latest 3.x), which also add what the book predates: f-strings, `match`, walrus, modern type hints, dataclasses, `pathlib`.

New pages go in `python-engineering/` before the existing advanced pages (OOP patterns 3, concurrency 4, tooling 5). Each page follows the learn-page + notebook-page standard (diagram per mechanism, RunnableCode run in the browser, PredictFirst, Remember, sources) and gets a 3D companion lesson built with the shared kit (name → object arrows, memory boxes, flow).

| # | Page (slug) | Core idea / misconception | Key visual |
|---|---|---|---|
| 1 | objects-and-variables | variables are names bound to objects, not boxes; mutability; `is` vs `==`; references | name tags → object boxes, `b = a` shares, `b.append` changes both, `x += 1` rebinds |
| 2 | numbers-and-strings | int/float/Decimal, floating-point error (0.1+0.2), immutable str, slicing, f-strings | float bits, string index/slice ruler |
| 3 | lists-and-tuples | list = growable array of references; aliasing vs copy (shallow/deep); tuple immutability, packing/unpacking | array of pointers, over-allocation growth, shallow vs deep copy |
| 4 | dicts-and-sets | hashing → buckets; keys must be hashable; O(1) average; insertion order (3.7+); set algebra | hash → bucket table with collision probing |
| 5 | control-flow-and-comprehensions | if/elif, while/for over iterables, break/else, `match`, comprehensions, walrus | loop over iterator, comprehension pipeline |
| 6 | functions-and-scope | arguments (positional, keyword, defaults, *args/**kwargs, `/` and `*`), LEGB scope, closures, mutable-default trap | call frames stack, LEGB rings |
| 7 | modules-and-packages | import runs a file once, `sys.modules`, packages, `__name__ == "__main__"` | import search → cache |
| 8 | exceptions-and-files | try/except/else/finally, raising, custom exceptions, `with` and files, `pathlib` | exception propagating up frames |
| 9 | classes-and-objects | class vs instance, `self`, `__init__`, attributes lookup, inheritance & MRO basics, dunder methods | instance → class → base lookup chain |

Then the existing pages continue: OOP patterns & functional Python → concurrency → tooling.

Progress is recorded per page in this file (`- [x] slug — commit`).
- [x] objects-and-variables — page + NameBindingDiagram + CopyDepthDiagram + 3D lesson lc-objects-and-variables (4 steps); both RunnableCode blocks run in the browser with matching output
- [x] numbers-and-strings — page + FloatStorageDiagram + StringSliceDiagram (2D only); both RunnableCode blocks run in the browser with matching output
- [x] lists-and-tuples — page + ListGrowthDiagram + TupleStepsDiagram (2D only)
- [x] dicts-and-sets — text page (agent)
- [x] control-flow-and-comprehensions — text page (agent)
- [x] functions-and-scope — text page (agent)
- [x] modules-and-packages — text page (agent)
- [x] exceptions-and-files — text page (agent)
- [x] classes-and-objects — text page (agent)
