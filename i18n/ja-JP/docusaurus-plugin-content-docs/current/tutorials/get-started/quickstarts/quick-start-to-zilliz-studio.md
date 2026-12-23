---
title: "クイックスタート：Zilliz Studio の探索 | Cloud"
slug: /quick-start-to-zilliz-studio
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Zilliz Studio のサンプルノートブックを使用して画像埋め込みを検査し、ほぼ重複する写真を削除し、選択した写真に最も類似する 5 枚の画像を見つけます。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-quick-start-to-zilliz-studio
sidebar_label: "クイックスタート"
sidebar_position: 2
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/quick-start-to-zilliz-studio/source.md"
channel: next
sidebar_custom_props:
  channel: next

---

import Admonition from '@theme/Admonition';
import Procedures from '@site/src/components/Procedures';

# クイックスタート：Zilliz Studio の探索

写真検索アプリを構築しているとします。類似画像を探すために写真を選択したところ、最初の 5 件の結果が同じショットのほぼ同一のコピーだった場合はどうでしょうか。どのコピーを削除し、その後検索すると何が返されますか。

Zilliz Studio では、データセットを探索し、データをクリーンアップする Python コードを記述して実行し、クラスターにデータを読み込む前に検索をテストできます。繰り返し実行する作業をスケジュールジョブにすることもできます。

このクイックスタートでは、組み込みのサンプルを使用して写真のコレクションをクリーンアップし、2 種類の異なる検索画像を試します。サンプルはメモリ内で実行され、クリーンアップされたデータセットを後で使用できるように保存します。クラスター、モデルエンドポイント、ローカルの Python インストールは必要ありません。

<Admonition type="info" title="Do I need a credit card?">

組織に無料のボリュームストレージがまだ残っている場合は、クレジットカードなしでこのサンプルを実行できます。各組織には、作成日から開始される 30 日間のトライアルが 1 回付与されます。新しいプロジェクトを作成しても、トライアルはリセットされません。

組織が無料ボリュームの割り当てを使い切っている場合、またはトライアルの有効期限が切れている場合にこのサンプルを実行するには、Organization Owner または Organization Billing Admin が、このサンプルを実行する前に[クレジットカードを追加](./subscribe-by-adding-credit-card)する必要があります。

</Admonition>

## サンプルノートブックを開く\{#open-the-example-notebook}

<Procedures>

1. Zilliz Cloud コンソールにサインインし、プロジェクトとリージョンを選択します。

1. Zilliz Studio で **Notebooks** を開きます。新しいプロジェクトでリストが空の場合は、少し待ってから **Notebooks** を開き直します。**examples** フォルダー内の **01 · Deduplicate & Search Images** を開きます。

    ![無料サンドボックスが選択されたサンプルノートブックと、3つの画像処理ステップのアウトライン](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/f0f00c6c481df8e082bed9a906c3e969e2194cfc0ed3ce67d57894bc1dfe1cf3.png)

1. **Step 1** の下にある最初の Python コードセルを見つけます。現時点ではコードを変更しないでください。

</Procedures>

**ノートブック**は、手順、コード、結果をまとめて保持します。各ブロックは **セル** です。1 つのコードセルを実行し、出力を確認してから次に進めます。このノートブックの 3 つのコードセルはデータを共有しているため、初回は順番に実行してください。

## 写真を読み込んで探索する\{#load-and-explore-the-photos}

**サンドボックス**は、Python コードを実行します。このサンプルは無料サンドボックスを使用し、サンプルファイル用のストレージを個別に作成します。サンプルを再実行すると、これらのファイルが上書きされる可能性があります。

<Procedures>

1. ノートブックの上部にあるコンピューティングセレクターに **1 vCPU · 2 GiB · Free** と表示されていることを確認します。

1. 最初のコードセルで **Run** をクリックします。出力テーブルが表示されるまで待ちます。このセルは、Hugging Face の公開 [jasperai/monet データセット](https://huggingface.co/datasets/jasperai/monet) からサンプルをダウンロードします。

    このセルを初めて実行すると、プロジェクト内でファイルを保存する場所である **ボリューム** が作成されます。ノートブックは、サンプルをこのボリュームの `raw/monet.parquet` として保存します。ボリューム名は `demo-visual-catalog-` で始まります。

1. 出力テーブルで、いくつかのサムネイルとキャプションを比較します。各行には、写真の視覚的特徴を表す数値のリストである **embedding** も含まれています。サンプルにはこれらのベクトルがすでに含まれています。

1. テーブルの上にある **Data Profile** をクリックします。**embedding** 列見出しの下にある概要を確認します。**512d** というラベルは、各画像に 512 個の値を持つベクトルがあることを示します。

    ![キャプション、美的スコア、512 次元の埋め込みを含む 789 枚の写真を示す Data Profile](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/8091de9f545f4f2c214006050bda6e9b5b88f2bcb060a706f4e1da21712ab1c7.png)

1. **embedding** の下にある概要をクリックし、**2D Embedding Map** を選択します。列名をクリックするとテーブルが並べ替えられます。テーブルがまだ読み込まれている場合は、行数がすべて表示されるまで待ちます。

    ![2D Embedding Map は、789 枚の写真をベクトルに基づく点としてプロットします](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/93cf5ccce0eb8730c2e83993b7fa78011b9d23de8d2d6947856156776a3df33f.png)

1. 近くにある点にカーソルを合わせ、サムネイルを比較します。色、被写体、構図が似ている写真を見つけられますか？

</Procedures>

このマップを使用すると、画像を視覚的に探索できます。次のセルでは、完全なベクトルを比較して、削除する写真を決定します。

## ほぼ重複する写真を削除する\{#remove-near-duplicates}

2 つ目のコードセルでは、2 つのベクトルが同じ方向をどの程度向いているかを測る指標である **コサイン類似度** を使用して、画像の各ペアを比較します。スコアが 1 に近いほど、一致度が高いことを示します。

このデータセットでは、スコアが `0.87` を超えるペアをほぼ重複として扱います。一致する各ペアのうち後ろの行を削除し、残りの行を `curated/monet_deduped.parquet` に保存します。元のファイルはそのまま残ります。

<Procedures>

1. 2 つ目のコードセルを実行します。

1. 出力テーブルの上に表示される件数を確認します。このサンプル実行では、16 組の一致ペアが見つかりましたが、789 行のうち削除されたのは 14 行のみでした。1 枚の写真が複数のペアに含まれることがあるため、クリーンアップ後のファイルには 775 枚の写真が含まれます。

    ![キャプションとコサイン類似度スコアを含む一致する画像ペア](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/294b90308a34063c94059a5e95183dad6da0e5bf522ce08cb659c0d2a1e26f76.png)

1. いくつかの行で **img_a** と **img_b** を比較し、次に **sim** スコアを確認します。これらのペアのうち、両方の画像を残したいものはありますか？しきい値は、独自のデータセットに合わせて見直すことができる選択です。

</Procedures>

## 写真で検索する\{#search-with-a-photo}

<Procedures>

1. デフォルトの `query_idx = 554` を指定して 3 つ目のコードセルを実行します。この値は、クリーンアップ済みデータセット内の行を選択します。

1. **Query** とラベル付けされた写真を見つけます。これを、コサイン類似度でランク付けされた最も近い 5 件の一致である **Top-1** から **Top-5** までと比較します。スコアだけでなく画像も確認します。結果には、似た被写体の異なるビューが表示されていますか？

    ![Query 行の夕日の写真と、類似度でランク付けされた最も近い 5 件の一致](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/b6785f955ba99061a2e227067e85593cd92331b829b293770d0b5a8b3e3b4c7c.png)

1. 3 つ目のセルの 1 行目を変更して、クリーンアップ済みデータセットの最初の写真を選択します。

    ```python
    query_idx = 0
    ```

1. 3 つ目のセルのみを再度実行します。このサンプルでは、**Query** が夕日の写真からエレベーター内の 2 人の子どもに変わります。新しい一致結果を前回の結果と比較します。

</Procedures>

データを再度ダウンロードしたりクリーンアップしたりせずに、別のクエリをテストしました。3 つ目のセルは、サンドボックス内の `deduped` テーブルを再利用しました。新しいセッションを開始して `deduped` が未定義であるというメッセージが表示された場合は、最初の 2 つのセルを順番に実行して再構築してください。サンドボックスを再起動すると Python 変数はクリアされますが、ボリューム上のファイルは保持されます。

## 作業を保存する\{#save-your-work}

**バージョン**は、ノートブックのコードと実行環境をキャプチャします。認証情報とセルの出力は含まれません。そのバージョンを利用可能な状態に保ちながら、ドラフトの編集を続行できます。

<Procedures>

1. ノートブックの上部にある **Save Version** をクリックします。

1. 必要に応じて、変更内容を説明するメモを入力します。

1. **Save Code & Environment** をクリックします。最初のバージョンである場合は、ノートブックに **Saved as v1** と表示されていることを確認します。

</Procedures>

## 次のステップ\{#whats-next}

<Admonition type="info" title="Requirements for other examples">

データベースクラスター、Spark、または Ray を使用するその他のサンプルでは、ボリュームトライアル中であっても、クレジットカードの登録が必要です。Spark と Ray を使用するには、それらのサービスへのアクセスも必要です。

</Admonition>

- **独自の分析を試します。** **Notebooks** で空のノートブックを作成するか、**Gallery** で他のデータソースやツールを使用するサンプルを探索します。
- **クリーンアップ済みデータを再利用します。** [ボリューム内のファイルを管理](./managed-volume)し、[データをクラスターにインポート](./import-data)する方法を確認します。
- **定期的な作業を自動化します。** 毎週新しい写真が追加される場合は、ノートブックを調整して各新しいバッチを読み取り、別の出力パスに書き込みます。保存済みバージョンを **pipeline** として公開し、**schedule** を設定します。各実行では、結果を確認できる **run** が作成されます。
