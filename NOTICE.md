# Third-party notices

## MyClash

`Script/nodexScriptMyClash.js` adapts the strategy-group layout, rule-set organization, region/rate grouping, and routing concepts from **MyClash** by AIsouler:

- Source: https://github.com/AIsouler/MyClash
- License: MIT (see the upstream `LICENSE` file)

The Nodex version is an independent adaptation to Nodex's restricted script contract. It does not include MyClash's DNS/hosts rewriting, proxy rewriting, custom proxies, or TUN configuration.

## bett-rules

The MyClash-style script downloads `.mrs` rule data from **bett-rules** by appshubcc at runtime:

- Source: https://github.com/appshubcc/bett-rules
- Data endpoint: `https://fastly.jsdelivr.net/gh/appshubcc/bett-rules@meta/geo/`

Rule data remains hosted by the upstream project and is not bundled in this repository. Consult the upstream repository for its current data license and notices.
