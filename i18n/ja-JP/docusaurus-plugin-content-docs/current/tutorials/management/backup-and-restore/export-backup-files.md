---
title: "バックアップファイルのエクスポート | Cloud"
slug: /export-backup-files
beta: PRIVATE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Zilliz Cloud コンソールを使用して、バックアップファイルをオブジェクトストレージにエクスポートできます。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-export-backup-files
sidebar_label: "バックアップファイルのエクスポート"
sidebar_position: 110
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/export-backup-files/source.md"

---

import Admonition from '@theme/Admonition';

# バックアップファイルのエクスポート

Zilliz Cloud コンソールを使用して、バックアップファイルをオブジェクトストレージにエクスポートできます。

<Admonition type="info" title="Notes">

この機能は、**Enterprise** プロジェクトの **Dedicated** クラスターを対象とする **Private Preview** です。この機能を有効にする場合、または関連するコストについて確認する場合は、[Zilliz Cloud サポート](https://support.zilliz.com/hc/en-us) にお問い合わせください。

</Admonition>

## 事前準備\{#before-you-start}

- Zilliz Cloud とオブジェクトストレージを統合していること。詳細な手順については、[AWS S3 との統合](./integrate-with-aws-s3)、[Azure Blob Storage との統合](./integrate-with-azure-blob-storage)、または [Google Cloud Storage との統合](./integrate-with-gcp) を参照してください。

- プロジェクトに対する **Organization Owner** または **Project Admin** のアクセス権を持っていること。必要な権限がない場合は、Zilliz Cloud 管理者にお問い合わせください。

## 手順\{#procedure}

Zilliz Cloud からバックアップファイルをエクスポートするには、Zilliz Cloud コンソールまたは RESTful API のいずれかを使用できます。

### Zilliz Cloud コンソールからエクスポートする\{#export-via-zilliz-cloud-console}

1. [Zilliz Cloud コンソール](https://cloud.zilliz.com/login) にログインします。

1. 左側のナビゲーションペインで **Backups** を選択します。

1. 表示されたページで対象のバックアップファイルを見つけ、**Actions** 列の **...** をクリックし、**Export** を選択します。

    <Admonition type="info" title="Notes">

    エクスポートできるのは、**Available** 状態のバックアップファイルのみです。

    </Admonition>

1. **Export Backup File** ダイアログボックスで、バックアップ設定を構成します。

    - **Cloud Region of クラスター in Backup File**: バックアップファイルが作成されたクラウドリージョンが表示されます。

    - **Integration**: Zilliz Cloud と統合されているオブジェクトストレージプロバイダーを選択します。

    - **Integration Configuration**: バックアップのエクスポート用に構成した特定のバケットを選択します。

    - **Directory**: オブジェクトストレージバケット内で、エクスポートしたバックアップファイルを保存するディレクトリパスを入力します。

1. **Export** をクリックします。

![バックアップファイルのエクスポート](https://zdoc-images.s3.us-west-2.amazonaws.com/export-backup-file.png "export-backup-file")

### RESTful API を使用してエクスポートする\{#export-through-restful-api}

[Export Backup Files](/reference/restful/export-backup-files-v2) RESTful API エンドポイントを介して Zilliz Cloud からバックアップファイルをエクスポートするには、事前に AWS S3 バケットの 1 つを Zilliz Cloud と統合し、その統合 ID を取得する必要があります。詳細については、[統合 ID の取得](./integrate-with-aws-s3#obtain-the-integration-id) を参照してください。

```bash
export BASE_URL="https://api.cloud.zilliz.com"
export TOKEN="YOUR_API_KEY"
export CLUSTER_ID="inxx-xxxxxxxxxxxxxxx"
export BACKUP_ID="backup-xxxxxxxxxxxxxxx"

curl --request POST \
--url "${BASE_URL}/v2/clusters/${CLUSTER_ID}/backups/${BACKUP_ID}/export" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
-d '{
    "integrationId": "inter-xxxxxxx",
    "directory": "destdir/"
}'
```

上記のリクエストに対する応答は、次のようなジョブ ID になります。

```bash
{
    "code": 0,
    "data": {
        "jobId": "job-0396450098cglufig6afm9"
    }
}
```

## エクスポートの進行状況を監視する\{#monitor-export-progress}

**Export** をクリックすると、エクスポートジョブが自動的に生成されます。

1. 左側のナビゲーションペインで [Jobs](/docs/job-center) ページに移動します。

1. ジョブの **Status** を監視します。

    - **IN PROGRESS**: ファイルをエクスポートしています。

    - **SUCCESSFUL**: バックアップファイルが正常にエクスポートされました。指定した S3 バケットでアクセスできます。

    - **ERROR**: ジョブが失敗しました。これは、Role ARN やバックアップファイルなど、エクスポート処理で使用されるリソースがジョブの実行中に削除された場合に発生する可能性があります。

![エクスポートジョブの監視](https://zdoc-images.s3.us-west-2.amazonaws.com/monitor-export-job.png "monitor-export-job")

## エクスポートジョブをキャンセルする\{#cancel-export-job}

ジョブが **IN PROGRESS** 状態のままで、続行しないことにした場合は、**Actions** 列で **Cancel** をクリックしてジョブをキャンセルできます。

<Admonition type="info" title="Notes">

途中でキャンセルしても、バケットに既にアップロードされたデータは削除されません。

</Admonition>
