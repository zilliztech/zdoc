---
title: "バックアップファイルを使用して Milvus から Zilliz Cloud へ移行する | Cloud"
slug: /via-backup-files
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Zilliz Cloud は、インフラストラクチャを自身で管理することなく Milvus ベクトルデータベースを使用したいユーザー向けに、フルマネージドのクラウドホスト型ソリューションとして Milvus を提供しています。このトピックでは、バックアップファイルを直接アップロードして Milvus から移行する方法について説明します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-via-backup-files
sidebar_label: "バックアップファイル経由"
sidebar_position: 57
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/via-backup-files/source.md"

---

import Admonition from '@theme/Admonition';
import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# バックアップファイルを使用して Milvus から Zilliz Cloud へ移行する

Zilliz Cloud は、インフラストラクチャを自身で管理することなく Milvus ベクトルデータベースを使用したいユーザー向けに、フルマネージドのクラウドホスト型ソリューションとして Milvus を提供しています。このトピックでは、バックアップファイルを直接アップロードして Milvus から移行する方法について説明します。

## 事前準備\{#before-you-start}

以下の前提条件を満たしていることを確認してください。

- 移行方法に応じて、移行に必要な準備を済ませていること：

    - **From Local File**：ローカルバックアップファイルを事前に用意してください。バックアップファイルの準備方法については、[移行用のバックアップファイルを準備する](./via-backup-files#prepare-backup-files-for-migration) を参照してください。

    - **From Object Storage**：Milvus オブジェクトストレージのパブリック URL とアクセス認証情報を用意してください。長期的または一時的な認証情報を選択できます。オブジェクトストレージ URL の詳細な例については、[FAQ](./via-backup-files#faq) を参照してください。

        <Admonition type="info" title="Notes">

        低レイテンシで安定したエクスペリエンスを確保するために、ターゲットクラスターと同じプロバイダーかつ同じリージョンにあるバケットまたは BLOB コンテナを使用することをお勧めします。

        </Admonition>


    - **From Volume**：

        - **マネージドボリューム**：非常に大きなローカルバックアップファイルの場合は、まずファイルを Zilliz Cloud の[マネージドボリューム](./managed-volume)にアップロードし、そのボリューム内のファイルパスを指定します。

        - **外部ボリューム**：バックアップファイルがクラウドオブジェクトストレージのバケットにある場合は、そのバケットにマッピングする[外部ボリューム](./external-volume)を作成します。その後、毎回認証情報を指定することなく、外部ボリュームから直接データを移行できます。


- **Organization Owner** または **Project Admin** のロールが付与されていること。必要な権限がない場合は、Zilliz Cloud の組織オーナーにお問い合わせください。

- ターゲットクラスターの CU サイズがソースデータを収容できることを確認してください。必要な CU サイズを見積もるには、[計算ツール](https://zilliz.com/pricing?_gl=1*qro801*_ga*MzkzNTY1NDM0LjE3Mjk1MDExNzQ.*_ga_Q1F8R2NWDP*MTc0NTQ4MzY1Ni4zMDEuMS4xNzQ1NDg0MTEzLjAuMC4w*_ga_KKMVYG8YF2*MTc0NTQ4MzY1Ni4yNTIuMS4xNzQ1NDg0MTEzLjAuMC4w#calculator) を使用してください。

## 移行用のバックアップファイルを準備する\{#prepare-backup-files-for-migration}

Milvus 2.x の移行データを準備するには、次の手順を実行してください。

<Procedures>

1. **[milvus-backup](https://github.com/zilliztech/milvus-backup/releases)** をダウンロードします。常に最新のリリースを使用してください。

    現在、Milvus 2.2 以降のバージョンから Zilliz Cloud クラスターにデータを移行できます。互換性のあるソースとターゲットの Milvus バージョンの詳細については、[Milvus Backup Overview](https://milvus.io/docs/milvus_backup_overview.md) を参照してください。

1. ダウンロードしたバイナリと同じ階層に **configs** フォルダーを作成し、**[backup.yaml](https://raw.githubusercontent.com/zilliztech/milvus-backup/master/configs/backup.yaml)** を **configs** フォルダーにダウンロードします。

    この手順を完了すると、ワークスペースフォルダーの構造は次のようになります：

    ```plaintext
    workspace
    ├── milvus-backup
    └── configs
         └── backup.yaml
    ```

1. **backup.yaml** をカスタマイズします。

    通常は、このファイルをカスタマイズする必要はありません。ただし、先に進む前に、次の構成項目が正しいことを確認してください：

    ```yaml
    ...
    # milvus proxy address, compatible to milvus.yaml
    milvus:
      address: localhost
      port: 19530
      ...

    # Related configuration of minio, which is responsible for data persistence for Milvus.
    minio:
      # Milvus storage configs, make them the same with milvus config
      storageType: "minio" # support storage type: local, minio, s3, aws, gcp, ali(aliyun), azure, tc(tencent), gcpnative
      # You can use "gcpnative" for the Google Cloud Platform provider. Uses service account credentials for authentication.
      address: localhost # Address of MinIO/S3
      port: 9000   # Port of MinIO/S3
      bucketName: "a-bucket" # Milvus Bucket name in MinIO/S3, make it the same as your milvus instance
      backupBucketName: "a-bucket" # Bucket name to store backup data. Backup data will store to backupBucketName/backupRootPath
      rootPath: "files" # Milvus storage root path in MinIO/S3, make it the same as your milvus instance
      ...
    ```

    <Admonition type="info" title="Notes">

    - Docker Compose を使用してインストールした Milvus インスタンスでは、`minio.bucketName` のデフォルトは `a-bucket`、`rootPath` のデフォルトは `files` です。

    - Kubernetes 上にインストールした Milvus インスタンスでは、`minio.bucketName` のデフォルトは `milvus-bucket`、`rootPath` のデフォルトは `file` です。

    </Admonition>

1. Milvus インストールのバックアップを作成します。

    ```plaintext
    ./milvus-backup --config backup.yaml create -n my_backup
    ```

1. バックアップファイルを取得します。

    ```plaintext
    ./milvus-backup --config backup.yaml get -n my_backup
    ```

1. バックアップファイルを確認します。

    - `minio.address` と `minio.port` を S3 バケットに設定した場合、バックアップファイルはすでに S3 バケットにあります。

    - `minio.address` と `minio.port` を Minio バケットに設定した場合、Minio Console または **mc** クライアントを使用してダウンロードできます。

        - [Minio Console](https://min.io/docs/minio/kubernetes/upstream/administration/minio-console.html) からダウンロードするには、Minio Console にログインし、`minio.address` で指定したバケットを特定して、バケット内のファイルを選択し、**Download** をクリックしてダウンロードします。

        - [the ](https://min.io/docs/minio/linux/reference/minio-mc.html#mc-install)**[mc](https://min.io/docs/minio/linux/reference/minio-mc.html#mc-install)**[ client](https://min.io/docs/minio/linux/reference/minio-mc.html#mc-install) を使用する場合は、次のようにします：

            ```plaintext
            # configure a Minio host
            mc alias set my_minio https://<minio_endpoint> <accessKey> <secretKey>

            # List the available buckets
            mc ls my_minio

            # Download a file from the bucket
            mc cp --recursive my_minio/<your-bucket-path> <local_dir_path>
            ```

1. ダウンロードしたアーカイブを解凍し、**backup** フォルダーの内容のみを Zilliz Cloud にアップロードします。

</Procedures>

## Zilliz Cloud にデータを移行する\{#migrate-data-to-zilliz-cloud}


バックアップファイルの準備ができたら、ローカルファイル、オブジェクトストレージ、またはボリューム、あるいはオブジェクトストレージからデータを移行できます。



<Supademo id="cmbhd2wj85jktsn1rnjmi4t5o" title=""  />

<Procedures>

1. **Migrations** をクリックします。

1. **Backup File** をクリックします。

1. バックアップファイルのアップロード方法を選択します。

1. バックアップファイルをアップロードします。

1. **Next** をクリックします。

1. ターゲットクラスターを選択します。

1. ターゲットデータベースを選択します。

1. 移行するコレクションを選択します。

1. **Next** をクリックします。

</Procedures>

<Admonition type="info" title="Notes">

ソースコレクションで全文検索がすでに有効になっている場合、移行後、Zilliz Cloud はその Function 設定をターゲットコレクションに保持します。この継承された設定は変更できません。

</Admonition>

## 移行プロセスを監視する\{#monitor-the-migration-process}


**Migrate** をクリックすると、移行ジョブが生成されます。移行の進行状況は [Jobs](/docs/job-center) ページで確認できます。ジョブのステータスが **In Progress** から **Successful** に変わると、移行は完了です。



<Supademo id="cme9my2nn4b64h3pyiyvsakqb" title=""  />

<Procedures>

1. プロジェクトページで **Jobs** をクリックします。

1. ターゲットジョブに移動し、**Actions** の下にある **...** をクリックします。

1. **View Details** をクリックします。

1. ジョブの詳細を表示します。

</Procedures>

<Admonition type="info" title="Notes">

移行後、ターゲットクラスター内のコレクション数とエンティティ数がデータソースと一致することを確認してください。不一致が見つかった場合は、エンティティが不足しているコレクションを削除して、再移行してください。

</Admonition>

## 移行後\{#post-migration}

移行ジョブが完了したら、次の点に注意してください：

- **インデックスの作成**：移行プロセスは、移行されたコレクションに対して [AUTOINDEX](./autoindex-explained) を自動的に作成します。

- **手動でのロードが必要**：自動インデックス作成が行われるものの、移行されたコレクションはすぐに検索またはクエリ操作に使用できるわけではありません。Zilliz Cloud でコレクションを手動でロードして、検索およびクエリ機能を有効にする必要があります。詳細については、[コレクションのロードとリリース](./load-release-collections) を参照してください。

## 移行ジョブをキャンセルする\{#cancel-migration-job}

移行プロセスで問題が発生した場合は、次の手順でトラブルシューティングを行い、移行を再開できます：


<Procedures>

1. [Jobs](/docs/job-center) ページで、失敗した移行ジョブを特定してキャンセルします。

1. **Actions** 列の **View Details** をクリックして、エラーログにアクセスします。

</Procedures>



## FAQ\{#faq}

1. **オブジェクトストレージバケットに保存されたバックアップファイルから移行する場合、どのような形式の URL に従う必要がありますか？**

    次の表に、さまざまなオブジェクトストレージサービスの URL の例を示します。バックアップファイルから移行する場合、選択できるのはバックアップフォルダーのみであることに注意してください。

    <table>
       <tr>
         <th colspan="2"><p><strong>クラウドオブジェクトストレージ</strong></p></th>
         <th><p><strong>URL 形式</strong></p></th>
       </tr>
       <tr>
         <td rowspan="3"><p><strong>Amazon S3</strong></p></td>
         <td><p>AWS オブジェクト URL（仮想ホスト形式）</p></td>
         <td><p>https://&lt;bucket_name&gt;.s3.&lt;region-code&gt;.amazonaws.com/&lt;folder_name&gt;/</p></td>
       </tr>
       <tr>
         <td><p>AWS オブジェクト URL（パス形式）</p></td>
         <td><p>https://s3.&lt;region-code&gt;.amazonaws.com/&lt;bucket_name&gt;/&lt;folder_name&gt;/</p></td>
       </tr>
       <tr>
         <td><p>Amazon S3 URI</p></td>
         <td><p>s3://&lt;bucket_name&gt;/&lt;folder_name&gt;/</p></td>
       </tr>
       <tr>
         <td rowspan="2"><p><strong>Google Cloud Storage</strong></p></td>
         <td><p>GSC パブリック URL</p></td>
         <td><p>https://storage.cloud.google.com/&lt;bucket_name&gt;/&lt;folder_name&gt;/</p></td>
       </tr>
       <tr>
         <td><p>GSC gsutil URI</p></td>
         <td><p>gs://&lt;bucket_name&gt;/&lt;folder_name&gt;/</p></td>
       </tr>
       <tr>
         <td colspan="2"><p><strong>Azure Blob Storage</strong></p></td>
         <td><p>https://&lt;storage_account&gt;.blob.core.windows.net/&lt;container&gt;/&lt;folder&gt;/</p></td>
       </tr>
    </table>
