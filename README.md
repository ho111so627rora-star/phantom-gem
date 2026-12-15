# Phantom Gem ｜ ファントムジェム

**左右のカップに何を隠すか。相手の狙いを読みながら宝石を奪い合う、3Dオンラインボードゲームです。**

[**ブラウザで遊ぶ**](https://ho111so627rora-star.github.io/phantom-gem/)　・　[**App Storeで見る**](https://apps.apple.com/jp/app/phantom-gem/id6815551125)　・　[実装のポイント](#実装のポイント)

アプリ開発 **Sora Iida**　｜　原作・運営 **Yusaku Fujiwara**

<p align="center">
  <img src="https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/ad/53/b0/ad53b004-fe12-6aef-6461-83d1162ce9f5/PhantomGem_U63d0_U51fa_U75281.png/320x480bb.jpg" width="30%" alt="Phantom Gem のApp Store掲載画像 1">
  <img src="https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/cd/38/f5/cd38f5fa-093c-296d-b2ff-4f7bb22d0b8f/PhantomGem_U63d0_U51fa_U75282.png/320x480bb.jpg" width="30%" alt="Phantom Gem のApp Store掲載画像 2">
  <img src="https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/87/17/15/8717154f-1b12-b2ab-d5e5-419df09a9574/PhantomGem_U63d0_U51fa_U75283.png/320x480bb.jpg" width="30%" alt="Phantom Gem のApp Store掲載画像 3">
</p>

## まずは1人で遊ぶ

「ゲームを作る」から「4人通常戦」→「1人プレイ」を選ぶと、CPU 3人と対戦できます。友人と遊ぶ場合はルームコードを共有します。2人で読み合いに集中できる「1対1デュエル」もあります。

手前の左右のカップに駒を入れ、全員が伏せたら一斉に公開。高得点の宝石を狙うか、相手が狙うと読んで泥棒を仕込むか。4人通常戦では10ターンの合計点を競います。

## 実装のポイント

### 同じ卓を、それぞれの席から見る

Three.jsのカメラを席ごとに回転し、自分のカップが常に手前に来るようにしました。対戦相手が変わっても、どのカップ同士で勝負するかを金色と水色の線で追えます。スマートフォンの描画負荷を抑えるため、フレームレートとピクセル比に上限を設けています。

[3Dシーン](src/components/table/scene.ts) · [対戦ライン](src/components/table/matchGuide.ts) · [描画制御](src/components/table/TableCanvas.tsx)

### 全員が伏せるまで、相手の手を秘密にする

対戦の進行と判定はサーバーが管理します。公開前は、ほかのプレイヤーが選んだ駒をAPIの応答から除外します。全員の選択がそろうとサーバーが共通の公開時刻を決め、各端末でカウントダウンします。

[ルームの進行管理](src/server/roomCore.ts) · [プレイヤー別の情報制御](src/server/publicGame.ts) · [テスト](src/server/publicGame.test.ts)

### 相手の公開履歴から次の手を読むCPU

CPUは左右のカップごとに相手の傾向を推定します。目先の得点に加え、盗まれるリスクや4色をそろえるボーナスも考慮します。

判断ロジックの効果を調べるため、乱数シードを固定し、席を交代しながら新CPU 1人と旧CPU 3人を対戦させました。**120試合中92試合で新CPUが首位（同率を含む）** になり、平均得点は新CPUが32.5点、旧CPUが1人あたり17.1点でした。

[CPUの実装](src/game/cpu.ts) · [比較テストと再現条件](src/game/cpu.test.ts)

## 技術構成

| 領域 | 使用技術・実装 |
| --- | --- |
| 画面・操作 | Next.js / React / TypeScript |
| 3D描画 | Three.js |
| 対戦ルール | [UIから独立したTypeScriptのゲームエンジン](src/game/engine.ts) |
| 公開環境 | GitHub Pages / Supabase Edge Functions / PostgreSQL |
| iOS | [Capacitor](capacitor.config.ts) |
| テスト | Vitest / Playwright |

公開環境とローカル環境で[対戦ロジック](src/server/roomCore.ts)を共有しています。[公開構成](DEPLOY.md)ではSupabaseを利用し、ローカルでは対戦データを `.data/rooms/` に保存します。

## ローカルで起動する

Node.js 22以上を使用します。ローカルで遊ぶ場合はSupabaseの設定は不要です。

```sh
git clone https://github.com/ho111so627rora-star/phantom-gem.git
cd phantom-gem
npm ci
npm run dev
```

[http://localhost:3000](http://localhost:3000) を開きます。

<details>
<summary>テストと本番ビルド</summary>

```sh
npm test
npm run typecheck
npm run build
npm start
```

Vitestでは得点計算や秘密情報の扱いに加え、100試合を通じてサイコロの総数が保たれることも検証します。[E2Eテスト](e2e/game.spec.ts)はサーバーの起動中に別のターミナルで `npx playwright test` を実行します。[Playwright設定](playwright.config.ts)はWindows版Edgeを指定しています。環境に合わせて実行パスを変更してください。

</details>

<details>
<summary>4人通常戦のルールと画面操作</summary>

### 対面するカップの対応
左右は各プレイヤー自身から見た向きです。自分の左カップは対戦相手の右カップ、自分の右カップは相手の左カップと対決します。正面・右隣・左隣のどの席が対戦相手でも同じ対応です。卓上の金色の線は自分の左と相手の右、水色の線は自分の右と相手の左を結びます。CPUもこの対応で相手の公開履歴を予測します。

### 色と数字の重複
自分の左右が同じ色・同じ数字の場合だけゾロ目となり、自分では得点化できません。赤1＋青1のように色が異なる場合は、同じ数字でもそれぞれ得点になります。異色の同数はバッティング判定から除外しません。

### 思考時間
各ターンの駒の選択は全員共通で60秒です。残り時間を表示し、残り10秒から強調します。期限はサーバーが保持し、再読み込みでも延長されません。期限後の最初のポーリングまたは操作で、未確定のプレイヤーだけCPUが合法手を選んで確定します。選択済みの駒は維持します。公開後の確認待ちに時間制限はありません。

### 採掘演出と進行ボタン
採掘は宝箱を混ぜる演出の後、獲得したサイコロを表示します。演出中は採掘の結果・記録・手持ちへの追加表示を待ち、結果表示後に次へ進めます。動きを減らす設定では演出を短縮します。確認・次ターン・劇薬の選択は卓の上のコンパクトな操作バーに配置し、スクロールしても画面上端に残ります。

### 採掘の秘密情報
採掘したサイコロの色とガチャ演出は本人だけに表示します。他プレイヤーには採掘した事実のみ公開します。APIは相手の未使用宝石、相手の採掘イベント、採掘袋の色別内訳を送信せず、記録も色を伏せます。得点化済みの宝石と公開したカップは全員に見えます。CPUも相手の秘密の所持色や採掘袋の内訳を参照せず、公開情報から予測します。

### 劇薬での獲得枠の再開放
劇薬で通常の獲得済み宝石を失わせたら、その色・数字のマーケット枠も空け、全員が再び選べるようにします。完売後に追加獲得した1点は通常の番号枠を占有していないため、失っても別の宝石の枠を空けません。完売中に選んだ追加1点は、同じターンの劇薬で枠が空いても追加1点として処理します。

</details>
