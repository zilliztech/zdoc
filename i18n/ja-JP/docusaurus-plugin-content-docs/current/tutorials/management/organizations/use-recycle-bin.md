---
title: "Recycle Bin を使用する | Cloud"
slug: /use-recycle-bin
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Zilliz Cloud の Recycle Bin 機能は、意図的に削除された場合でも、トライアルの有効期限切れやサービスの停止が原因で削除された場合でも、削除されたすべての Serverless および Dedicated クラスターの記録を保持することでデータを保護します。削除を取り消したい場合や、誤ってクラスターを削除した場合は、Recycle Bin で 30 日間の猶予期間内にクラスターを復元できます。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-use-recycle-bin
sidebar_label: "Recycle Bin を使用する"
sidebar_position: 59
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/use-recycle-bin/source.md"

---

import Admonition from '@theme/Admonition';
import Procedures from '@site/src/components/Procedures';

# Recycle Bin を使用する


Zilliz Cloud の Recycle Bin 機能は、意図的に削除された場合でも、トライアルの有効期限切れやサービスの停止が原因で削除された場合でも、削除されたすべての Serverless および Dedicated クラスターの記録を保持することでデータを保護します。削除を取り消したい場合や、誤ってクラスターを削除した場合は、Recycle Bin で 30 日間の猶予期間内にクラスターを復元できます。



Recycle Bin を使用するには、**Organization Owner** である必要があります。


## 事前準備\{#prerequisites}

Recycle Bin 内のクラスターを復元するには、[支払い方法を追加](/docs/payment-billing)する必要があります。


## Recycle Bin 内の削除されたクラスターを復元する\{#restore-a-dropped-cluster-in-the-recycle-bin}


![use-recycle-bin](https://zdoc-images.s3.us-west-2.amazonaws.com/use-recycle-bin.png "use-recycle-bin")



<Procedures>

1. 削除されたクラスターが属する組織に移動します。

1. 左側のナビゲーションメニューまたは上部のナビゲーションアイコンから **Recycle Bin** にアクセスします。

1. 復元するクラスターを見つけます。**Actions** ドロップダウンから **Restore Full クラスター** を選択します。

1. 復元するクラスターを構成します。

    1. この組織内の別のプロジェクトにクラスターを復元できますが、別のクラウドリージョンには復元できません。

    1. クラスターの名前を変更し、クエリ CU の数をリセットできます。

    1. 削除されたクラスターの保持状況によっては、復元ページで別のターゲット Milvus バージョンを選択できる場合があります。バージョンセレクターを利用できる場合は、復元するクラスターの Milvus バージョンを選択します。バージョンセレクターを利用できない場合、復元されたクラスターは元のクラスターのバージョンを使用し、ターゲットバージョンは変更できません。

    <Admonition type="info" title="Notes">

    クラスター内のコレクションのロード状態は保持されます。

    </Admonition>

1. **Restore** をクリックします。Zilliz Cloud は指定された属性でクラスターの作成を開始し、作成されたクラスターにデータを復元します。

1. 新しい復元ジョブが生成されます。[ジョブ](./job-center)ページでクラスターの復元の進行状況を確認できます。ジョブのステータスが **IN PROGRESS** から **SUCCESSFUL** に変わると、復元は完了します。

</Procedures>
