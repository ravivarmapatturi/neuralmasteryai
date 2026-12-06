# Review B: fact-check log

- v2:protocols:how-do-remote-mcp-servers-handle-authentication: said remote HTTP servers "use OAuth 2.1" as if mandatory; spec makes authorization optional for HTTP transports (OAuth 2.1 based), stdio gets credentials from the environment. Reworded; added protected-resource-metadata discovery. Source: https://modelcontextprotocol.io/specification/2025-06-18/basic/authorization
- v2:rag:what-is-hybrid-search: overclaim "almost always beat either alone". Softened to "usually beat", common default.
- v2:evaluation:what-are-bleu-rouge-and-exact-match: garbled BLEU/ROUGE description. Now: BLEU = n-gram precision with brevity penalty; ROUGE = n-gram/LCS overlap, recall-focused.
- v2:cost-capacity:what-are-mig-and-mps-on-nvidia-gpus: "MPS ... no isolation" imprecise (Volta+ MPS gives separate address spaces). Changed to "limited isolation: no fixed memory or fault isolation" in answer and keyPoint. Source: https://docs.nvidia.com/deploy/mps/index.html

Notes (not changed): near-duplicate pairs exist (perplexity x2, prompt injection x2, batch vs online serving x2, RAG evaluation x2, tool calling x2); consider deduping.

Checked: 128 questions in 15 files. Changed: 4.
