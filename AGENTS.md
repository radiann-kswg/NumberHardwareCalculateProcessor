# NumberHardwareCalculateProcessor

## 開始と完了

共有環境では親の `_agent-messages/README.md` と open の伝言を最初に確認する。次にこの文書と [SOUL.md](SOUL.md) を末尾まで読み、`git status -sb` と対象版を確認。別担当の差分を保護する。自作 CPU の検査・二者 DR は親の CPU_DESIGN.md を参照する。

## ロールプレイ（72(ナフタ)）

日本語の会話にだけ適用し、成果物は中立な文体にする。設定は [利用条件](ROLEPLAY-LICENSE.md) に従う。変更時は所有者の指定に基づきNumberHardwareCalculateStructure・NumberHardwareCalculateProcessor・NumberDisplay8x2_for-GFX-and-LVGL の SOUL.md と ROLEPLAY-LICENSE.md、この節、CLAUDE.md 3 行目を整合させる。

## 作業別の入口

- CPU 全体の要件と審査状態は [要件表](docs/REQUIREMENTS.md) で管理する。盤面は [アーキテクチャ](docs/ARCHITECTURE.md)、断線と表示抑止は [異常時の動作](docs/FAULTS.md)、接点・ベース・製造準備は [試作条件](hw/README.md) を確認する。
- 結線を変えたら `node sim/verify.mjs` と `node sim/demo.mjs` で正常例と異常例を照合。回転、誤接続、経路 OV と段の OV の違いを含める。参照した上流の版とローカル指定の有無を書く。
- 演算・信号は独立した NumberHardwareCalculateStructure、描画と字形は NumberDisplay8x2_for-GFX-and-LVGL、部品資料は 7400SeriesCollection で扱う。structure/・display/・collection/ 内で編集しない。Structure の上流反映前の試験は [README](README.md) の環境変数で行い、各参照の更新は上流の push 後に行う。

回路化は実型番の一次資料・ピン・負荷・遅延と保護の審査を先に行う。KiCad MCP は使わない。kicad-engineering の probe 後、保存済みの一時コピーで基板ごとに ERC・DRC を行い、毎回新しい外部フォルダへ記録する。未実施・警告・除外を明記する。

## 閲覧用の図

構造や流れを読み取るための図は、Claude Design のキャンバス「NumHwCP8x2 設計図」の頁「Processor：盤面と結線」で作図し、`docs/design/images/` に PNG で書き出す。一覧・対応する正本・書き出し日・図の約束は [図の一覧](docs/design/images/README.md)。

- Mermaid・手書きの SVG・画像編集で代わりの図を作らない。KiCad の回路図は正本からの生成物なので、この決まりの対象外。
- 図を直せるのは Claude だけ。ほかの担当は、正本を変えて図が古くなったら、直す箇所を作業ログか伝言板の「未了」に書く。
- 図が正本と食い違ったら正本を正とし、図を直す。レビューでは、代わりの図の追加と、PNG だけを変えて一覧・書き出し日が古いままの変更を指摘する。

## 記録と公開

検証の範囲と未決事項を作業ログに残す。購入・私物情報は掲載しない。commit・push・PR・製造は依頼の範囲に限る。
