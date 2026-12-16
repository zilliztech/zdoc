---
title: "バックアップツールを使用した Milvus から Zilliz Cloud への移行 | Cloud"
slug: /via-stage
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Zilliz Cloud は、Milvus からデータを移行するためのバックアップツールを提供しています。このバックアップツールを使用すると、ユーザーは複雑な詳細を手動で処理することなく、データ移行をより簡単かつ効率的に実行できます。これにより、使いやすさと成功率が大幅に向上します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-via-stage
sidebar_label: "バックアップツール経由"
sidebar_position: 85
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/via-stage/source.md"

---

import Admonition from '@theme/Admonition';
import Procedures from '@site/src/components/Procedures';

# バックアップツールを使用した Milvus から Zilliz Cloud への移行

Zilliz Cloud は、Milvus からデータを移行するためのバックアップツールを提供しています。このバックアップツールを使用すると、ユーザーは複雑な詳細を手動で処理することなく、データ移行をより簡単かつ効率的に実行できます。これにより、使いやすさと成功率が大幅に向上します。

この機能により、次のようなさまざまな移行シナリオにおける運用上の複雑さを解消します。

- ローカルバックアップファイルを使用した移行時のファイルサイズ制限。

- バケットベースの移行を使用する際の、クラウドプロバイダーごとに異なるクラウドストレージバケット構成の把握。

- エンドポイントベースの移行を実行する際の、Milvus インスタンスエンドポイントへのネットワークアクセス確保。

## 事前準備\{#before-you-start}

- **Organization Owner** または **Project Admin** のロールが付与されていること。必要な権限がない場合は、Zilliz Cloud の Organization Owner に連絡してください。

- 移行先クラスターのクエリ CU 数がソースデータを収容できること。必要なクエリ CU 数を見積もるには、[計算ツール](https://zilliz.com/pricing?_gl=1*qro801*_ga*MzkzNTY1NDM0LjE3Mjk1MDExNzQ.*_ga_Q1F8R2NWDP*MTc0NTQ4MzY1Ni4zMDEuMS4xNzQ1NDg0MTEzLjAuMC4w*_ga_KKMVYG8YF2*MTc0NTQ4MzY1Ni4yNTIuMS4xNzQ1NDg0MTEzLjAuMC4w#calculator) を使用してください。

## 手順\{#procedure}

この手順では、Milvus Backup を使用してバックアップファイルを準備し、Zilliz Cloud にアップロードしたうえで、指定した移行先の Zilliz Cloud クラスターに移行します。

<Procedures>

1. **[milvus-backup](https://github.com/zilliztech/milvus-backup/releases)** をダウンロードします。常に最新リリースを使用してください。

    現在、Milvus 2.2 以降のバージョンから Zilliz Cloud クラスターにデータを移行できます。互換性のある移行元と移行先の Milvus バージョンの詳細については、[Milvus Backup Overview](https://milvus.io/docs/milvus_backup_overview.md) を参照してください。

1. ダウンロードしたバイナリと同じ場所に **configs** フォルダーを作成し、**[backup.yaml](https://raw.githubusercontent.com/zilliztech/milvus-backup/master/configs/backup.yaml)** を **configs** フォルダーにダウンロードします。

    この手順を完了すると、ワークスペースフォルダーの構造は次のようになります。

    ```plaintext
    workspace
    ├── milvus-backup
    └── configs
         └── backup.yaml
    ```

1. **backup.yaml** をカスタマイズします。

    1. 次の構成項目を設定します。

        ```yaml
        ...
        cloud:
          address: https://api.cloud.zilliz.com
          apikey: <your-api-key>
        ...
        ```

        - `cloud.address`

            Zilliz Cloud のコントロールプレーンエンドポイントです。値は `https://api.cloud.zilliz.com` です。

        - `cloud.apikey`

            移行先クラスターを操作するのに十分な権限を持つ、有効な Zilliz Cloud API キーです。詳細については、[API キー](./manage-api-keys) を参照してください。

    1. 次の構成項目が正しいことを確認します。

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

    - Docker Compose を使用してインストールされた Milvus インスタンスでは、`minio.bucketName` のデフォルト値は `a-bucket`、`rootPath` のデフォルト値は `files` です。

    - Kubernetes にインストールされた Milvus インスタンスでは、`minio.bucketName` のデフォルト値は `milvus-bucket`、`rootPath` のデフォルト値は `file` です。

    </Admonition>

1. Milvus インストール環境のバックアップを作成します。

    ```bash
    ./milvus-backup --config backup.yaml create -n my_backup

    # my_backup is the name of the backup file
    # and will be used in the migrate command
    ```

1. 移行先の Zilliz Cloud クラスターを作成し、クラスター ID を控えてから、次のコマンドを実行して移行を開始します。

    ```bash
    ./milvus-backup migrate --cluster_id inxx-xxxxxxxxxxxxxxx -n my_backup

    # cluster_id is the ID of the target Zilliz Cloud cluster
    # my_backup is the name of the backup file created in the above command

    # The command output is similar to the following:
    # Successfully triggered migration with backup name: my_backup target cluster: inxx-xxxxxxxxxxxxxxx migration job id: job-xxxxxxxxxxxxxxxxxxx.
    # You can check the progress of the migration job in Zilliz Cloud console.
    ```

    このコマンドを実行すると、Milvus Backup は準備したバックアップファイルを Zilliz Cloud プラットフォームにアップロードし、移行ジョブを作成して、ジョブ ID をコマンド出力として返します。

    <Admonition type="info" title="Notes">

    Zilliz Cloud プラットフォームにアップロードされたバックアップファイルは、アップロード後 **3** 日間保持され、その後削除されます。

    </Admonition>

</Procedures>

## 移行プロセスの監視\{#monitor-the-migration-process}

**Migrate** をクリックすると、移行ジョブが生成されます。[Jobs](/docs/job-center) ページで移行の進行状況を確認できます。ジョブのステータスが **In Progress** から **Successful** に切り替わると、移行は完了します。

<Admonition type="info" title="Notes">

移行後、移行先クラスター内のコレクション数とエンティティ数がデータソースと一致していることを確認してください。不一致が見つかった場合は、エンティティが欠落しているコレクションを削除して再移行してください。

</Admonition>

![verify_collection](https://zdoc-images.s3.us-west-2.amazonaws.com/verifycollection.png "verify_collection")

## 移行後\{#post-migration}

移行ジョブが完了したら、次の点に注意してください。

- **インデックス作成**: 移行プロセスは、移行されたコレクションに対して [AUTOINDEX](./autoindex-explained) を自動的に作成します。

- **手動でのロードが必要**: 自動インデックス作成が行われるにもかかわらず、移行されたコレクションはすぐには検索またはクエリ操作に使用できません。Zilliz Cloud でコレクションを手動でロードして、検索およびクエリ機能を有効にする必要があります。詳細については、[ロードとリリース](./load-release-collections) を参照してください。

## 移行ジョブのキャンセル\{#cancel-migration-job}

移行プロセスで問題が発生した場合は、次の手順を実行してトラブルシューティングを行い、移行を再開できます。

<Procedures>

1. [Jobs](/docs/job-center) ページで、失敗した移行ジョブを特定してキャンセルします。

1. **Actions** 列の **View Details** をクリックして、エラーログにアクセスします。

</Procedures>
