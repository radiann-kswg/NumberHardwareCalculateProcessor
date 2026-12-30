# 閲覧用の図

NumHwC8x2 の図は Claude Design のキャンバス「NumHwC8x2 設計図」（https://claude.ai/artifact/CBX4hCA3PnfswzwAC3qnyA ）が編集元。PNG は 2 倍の解像度で書き出したもの。

| ファイル | アートボード | 示すこと |
|---|---|---|
| [two-paths.png](two-paths.png) | `BoardPaths` | 4×3 の盤で 127・1・−1 を並べ替えた 2 つの経路。この段の OV と経路の OV の違い |

- 図は論理だけを示す。IC の型番、電気の条件、遅れ、基板は含まない。
- 値の正本は `sim/board.mjs`・`sim/patch.mjs` と `examples/board-left.json`・`board-right.json`・`recover.json`。食い違いがあれば、図を直す。
- 図を直すときは、先にキャンバスを直してから PNG を書き出し直す。既存の CPU（7400sCCP・X5Y2DP）の図には書き足さない。
- 色: 橙 = OV。色だけに頼らず、値を文字でも書く。
