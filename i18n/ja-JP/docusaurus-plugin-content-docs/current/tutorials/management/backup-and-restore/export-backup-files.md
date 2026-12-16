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

この機能は、**Enterprise** プロジェクトの **Dedicated** クラスターを対象とした **Private Preview** です。この機能を有効にする場合、または関連するコストについて確認する場合は、[Zilliz Cloud サポート](https://support.zilliz.com/hc/en-us) にお問い合わせください。

</Admonition>

## 事前準備\{#before-you-start}

- Zilliz Cloud とオブジェクトストレージを統合済みであること。詳細な手順については、[AWS S3 との統合](./integrate-with-aws-s3)、[Azure Blob Storage との統合](./integrate-with-azure-blob-storage)、または [Google Cloud Storage との統合](./integrate-with-gcp) を参照してください。

- プロジェクトに対する **Organization Owner** または **Project Admin** アクセス権があること。必要な権限がない場合は、Zilliz Cloud 管理者にお問い合わせください。

## 手順\{#procedure}

Zilliz Cloud コンソールまたは RESTful API のいずれかを使用して、Zilliz Cloud からバックアップファイルをエクスポートできます。

### Zilliz Cloud コンソールを使用してエクスポートする\{#export-via-zilliz-cloud-console}

1. [Zilliz Cloud コンソール](https://cloud.zilliz.com/login) にログインします。

1. 左側のナビゲーションパネルで **Backups** を選択します。

1. 表示されたページで対象のバックアップファイルを探し、**Actions** 列の **...** をクリックして、**Export** を選択します。

    <Admonition type="info" title="Notes">

    **Available** ステータスのバックアップファイルのみエクスポートできます。

    </Admonition>

1. **Export Backup File** ダイアログボックスで、バックアップ設定を行います：

    - **Cloud Region of クラスター in Backup File**：バックアップファイルが作成されたクラウドリージョンが表示されます。

    - **Integration**：Zilliz Cloud と統合されているオブジェクトストレージプロバイダーを選択します。

    - **Integration Configuration**：バックアップのエクスポート用に設定した特定のバケットを選択します。

    - **Directory**：エクスポートしたバックアップファイルを保存する、オブジェクトストレージバケット内のディレクトリパスを入力します。

1. 次に、**Export** をクリックします。

![export-backup-file](https://zdoc-images.s3.us-west-2.amazonaws.com/export-backup-file.png "export-backup-file")

### RESTful API を使用してエクスポートする\{#export-through-restful-api}

Zilliz Cloud から [Export Backup Files](/reference/restful/export-backup-files-v2) RESTful API エンドポイントを使用してバックアップファイルをエクスポートする前に、AWS S3 バケットのいずれかを Zilliz Cloud と統合し、その統合 ID を取得する必要があります。詳細については、[統合 ID の取得](./integrate-with-aws-s3#obtain-the-integration-id) を参照してください。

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

上記のリクエストへのレスポンスは、次のようなジョブ ID になります：

```bash
{
    "code": 0,
    "data": {
        "jobId": "job-0396450098cglufig6afm9"
    }
}
```

## エクスポートの進行状況を監視する\{#monitor-export-progress}

**Export** をクリックすると、エクスポートジョブが自動的に生成されます：

1. 左側のナビゲーションパネルで [Jobs](/docs/job-center) ページに移動します。

1. ジョブの **Status** を監視します：

    - **IN PROGRESS**：ファイルをエクスポートしています。

    - **SUCCESSFUL**：バックアップファイルが正常にエクスポートされました。指定した S3 バケットでアクセスできます。

    - **ERROR**：ジョブが失敗しました。これは、Role ARN やバックアップファイルなど、エクスポート処理で使用されるリソースがジョブの実行中に削除された場合に発生することがあります。

![monitor-export-job](https://zdoc-images.s3.us-west-2.amazonaws.com/monitor-export-job.png "monitor-export-job")

## エクスポートジョブをキャンセルする\{#cancel-export-job}

ジョブが **IN PROGRESS** ステータスのままで、続行しないことにした場合は、**Actions** 列の **Cancel** をクリックしてジョブをキャンセルできます。

<Admonition type="info" title="Notes">

途中でキャンセルしても、バケットにすでにアップロードされたデータは削除されません。

</Admonition>
