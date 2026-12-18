# Free AI Video Studio

GitHub Pagesで公開する、ブラウザー内動画生成ページです。ComfyUIへのローカル接続は使いません。WebGPUを利用する第三者の実験デモをページ内に埋め込み、ブラウザーGPUで推論します。モデルファイルとデモ画面はデモ提供元から読み込みます。埋め込みが利用できない場合は別タブで開けます。

## 公開

GitHub Pagesでホストできます。`main` ブランチへpushすると `.github/workflows/pages.yml` が自動でデプロイします。GitHubリポジトリの **Settings → Pages → Build and deployment → Source** を **GitHub Actions** に設定してください。

## デモの制限

- [WebT2V](https://github.com/WebGPU-Video-Diffusion/WebGPU-Video-Diffusion) の実験デモをページ内に埋め込んでいます。コードはこのリポジトリへ複製していません。
- デモの説明ではChrome/EdgeとWebGPU対応GPUが必要で、RTX 5070 Ti搭載ノートPCで8フレームの生成に約8〜10分、初回モデル読み込みに約1〜2分とされています。端末によって結果は異なります。
- デモは8フレーム固定の短い動画生成で、長さ無制限ではありません。一般的なPCでの動作も保証されません。
- 実際の生成画面は第三者のサイトです。モデルのダウンロード先やデータの扱いは、利用前にデモ提供元の案内を確認してください。

## 制限

- このサイトのWebGPU確認はブラウザー機能の有無を調べるだけで、生成性能やVRAM容量を保証しません。
