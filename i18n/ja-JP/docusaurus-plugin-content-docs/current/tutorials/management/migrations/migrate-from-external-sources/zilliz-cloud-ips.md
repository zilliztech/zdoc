---
title: "Zilliz Cloud の IP アドレス | Cloud"
slug: /zilliz-cloud-ips
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Zilliz Cloud は、一連の固定 IP アドレスを使用して、データソースからデータを取得し、ターゲットクラスターに送信します。Zilliz Cloud がこれを行えるようにするには、これらの IP アドレスをファイアウォールの許可リストに追加する必要があります | Cloud"
type: origin
displayed_sidebar: default
token: cloud-zilliz-cloud-ips
sidebar_label: "Zilliz Cloud の IP アドレス"
sidebar_position: 9
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/zilliz-cloud-ips/source.md"

---

# Zilliz Cloud の IP アドレス

Zilliz Cloud は、一連の固定 IP アドレスを使用して、データソースからデータを取得し、ターゲットクラスターに送信します。Zilliz Cloud がこれを行えるようにするには、これらの IP アドレスをファイアウォールの許可リストに追加する必要があります。

- Zilliz Cloud サービスの IP アドレス

- ターゲットクラスターが存在するクラウドリージョンの IP アドレス

## Zilliz Cloud サービスの IP アドレス\{#zilliz-cloud-service-ip-addresses}

<RegionIps scope="service" />

## ターゲットクラスターのリージョン IP アドレス\{#target-cluster-region-ip-addresses}

ターゲット Zilliz Cloud クラスターのクラウドサービスプロバイダーおよびリージョンに対応する IP アドレスを許可リストに追加します。

### AWS\{#aws}

<RegionIps provider="aws" />

### GCP\{#gcp}

<RegionIps provider="gcp" />

### Azure\{#azure}

<RegionIps provider="azure" />
