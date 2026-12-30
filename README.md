# NumHwCP8x2 ｜ NumberHardwareCalculateProcessor

ブロックの位置と向きが計算式になるハードウェアブループリント CPU。CP は Calculate Processor の略。4 列 × 3 行の試験盤で定数、加算、乗算、分配、表示を組み替える。現在動くのは静的な論理モデル。物理接点と演算回路は審査前。

[CPU 全体の要件と段階](docs/REQUIREMENTS.md) ・ [断線の実験](docs/FAULTS.md) ・ [ユニットごとの回路構造（Structure）](https://github.com/radiann-kswg/NumberHardwareCalculateStructure)

![3 と 5 を対角に置いた分配器で加算器と乗算器に送り、左上に和の 8、右下に積の 15 を表示する](docs/design/images/parallel-add-mul.png)

## 動かす

Node.js 24 で確認。リポジトリのルートで、固定した [NumberHardwareCalculateStructure](https://github.com/radiann-kswg/NumberHardwareCalculateStructure) だけを取得する。部品資料用の `collection/` は論理試験には不要。

```powershell
git submodule update --init -- structure
node structure/model/verify.mjs
node sim/demo.mjs examples/board-pair.json
node sim/demo.mjs
node sim/verify.mjs
```

同じ 0 のまま切れた線を比較するには [受信端の常時監視実験](docs/FAULTS.md#同じ値のまま切れる線を監視する) を参照。既定は片引き、`--window` は窓比較案。

数字表示ブロックの試験には `git submodule update --init -- display` も実行する。[表示器の固定版](https://github.com/radiann-kswg/NumberDisplay8x2_for-GFX-and-LVGL/tree/ee88a18cc5a86ea9cd9e004f6fbb5a3cdb2909d4) にビルド方法とプレビューがある。実演の DISPLAY16 行はポート全体の 4 桁と、画面の DEC・HEX（INT8 は 2 桁）を分けて示す。FP16 は表示器単体の試験入力。でんきチップは字形の再生成専用で、通常の表示には不要。再生成は表示器の独立作業コピーで行う。

開発中に限り、環境変数 `BLUEPRINT_STRUCTURE_DIR` に独立した上流のルートを指定できる。固定版を試すときは変数を解除し、起動時に `Local Structure` と表示されないことを確認する。

| 実験 | 読み取ること |
|---|---|
| [最初の 4 枚](examples/board-add.json) | 定数を加算器の左と上に置き、右の表示器で 8 を読む |
| [直進と左右の曲がり](examples/board-route.json) | 7 か所の接続を追い、D3 に −106 と経路 OV が届くことを確認する |
| [3 と 5 の並列計算](examples/board-pair.json) | A1 に和の 8、D2 に積の 15。定数を変えると両方が変化する |
| [左から加算](examples/board-left.json) ・ [右から加算](examples/board-right.json) | 同じ 127 を表示しても経路の OV が変わる |
| [途中だけ OV](examples/recover.json) | 最終段の OV が 0 に戻っても経路の OV は 1 |

[盤面と実験の解説](docs/ARCHITECTURE.md) ・ [実物の試作条件](hw/README.md) ・ [上流の演算仕様](https://github.com/radiann-kswg/NumberHardwareCalculateStructure)

[MIT](LICENSE) ・ [会話用設定の利用条件](ROLEPLAY-LICENSE.md)
