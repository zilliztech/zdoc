---
title: "FAQ: はじめに | Cloud"
slug: /faq-get-started
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "このトピックでは、Zilliz Cloud を使い始める際に発生する可能性がある問題と、その解決策を一覧で示します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-faq-get-started
sidebar_label: "FAQ: はじめに"
sidebar_position: 2
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/faq-get-started/source.md"

---

# FAQ: はじめに

このトピックでは、Zilliz Cloud を使い始める際に発生する可能性がある問題と、その解決策を一覧で示します。

## 目次\{#contents}


- [Zilliz Cloud と他のベクトル検索ソリューションのパフォーマンス比較はありますか？](#is-there-any-performance-comparison-between-zilliz-cloud-and-other-vector-search-solutions)
- [Zilliz Cloud ではどの種類のインデックスがサポートされていますか？](#which-type-of-index-is-supported-by-zilliz-cloud)
- [Zilliz Cloud の検索レイテンシはどのくらいですか？](#what-is-the-search-latency-of-zilliz-cloud)
- [料金はすべてのリージョンで同じですか？](#is-pricing-the-same-in-every-region)
- [無料トライアルの終了後はどうなりますか？](#what-happens-after-the-free-trial)
- [マーケットプレイスでの Zilliz Cloud の料金はどのくらいですか？](#what-is-the-pricing-of-zilliz-cloud-on-marketplaces)
- [クレジットを追加申請できますか？](#can-i-apply-for-more-credits)
- [無料トライアルを延長できますか？](#can-i-extend-my-free-trial)
- [さらに技術サポートを受けるにはどうすればよいですか？](#how-can-i-get-further-technical-support)
- [GitHub アカウントでサインアップできますか？](#can-i-sign-up-with-my-github-account)
- [サインアップ時にメール認証コードが届きませんでした。どうすればよいですか？](#during-signup-i-did-not-receive-the-email-verification-code-what-should-i-do)
- [登録に失敗したのはなぜですか？](#why-did-my-registration-fail)
- [Google または GitHub でサインアップする前に MFA を無効にする必要がありますか？](#do-i-need-to-disable-mfa-before-signing-up-with-google-or-github)



## FAQ\{#faqs}

### Zilliz Cloud と他のベクトル検索ソリューションのパフォーマンス比較はありますか？\{#is-there-any-performance-comparison-between-zilliz-cloud-and-other-vector-search-solutions}

はい。[VectorDBBench](https://zilliz.com/vector-database-benchmark-tool) はベクトルデータベースのベンチマークツールであり、これを使用して、Zilliz Cloud と他の主要なベクトルデータベースおよびクラウドサービスのパフォーマンスを比較できます。

### Zilliz Cloud ではどの種類のインデックスがサポートされていますか？\{#which-type-of-index-is-supported-by-zilliz-cloud}


現在、Zilliz Cloud は、検索パフォーマンスの向上に役立つ独自のインデックスタイプである AUTOINDEX のみをサポートしています。詳細については、[AUTOINDEX の説明](/docs/autoindex-explained) を参照してください。



ただし、当社がサポートする[いずれかのインデックス](https://milvus.io/docs/index.md)の使用に慣れている場合は、[リクエストを送信してください](https://support.zilliz.com/hc/en-us)。アプリケーションの要件を評価し、インデックスを有効化できるよう支援します。

### Zilliz Cloud の検索レイテンシはどのくらいですか？\{#what-is-the-search-latency-of-zilliz-cloud}

検索レイテンシは、クラスタータイプとデータ量によって異なります。

| top_k | Performance-optimized クラスターのレイテンシ（768 次元、100 万ベクトル） | Capacity-optimized クラスターのレイテンシ（768 次元、500 万ベクトル） |
| --- | --- | --- |
| 10 | < 10 ms | < 50 ms |
| 100 | < 10 ms | < 50 ms |
| 250 | < 10 ms | < 50 ms |
| 1000 | 10 - 20 ms | 50 - 100 ms |


テスト結果の詳細については、[適切な CU の選択](/docs/cu-types-explained) を参照してください。

### 料金はすべてのリージョンで同じですか？\{#is-pricing-the-same-in-every-region}

要するに、クラウドサービスの料金は、プロバイダーやリージョンによって異なることがよくあります。こうした違いには、クラウドデータベースサービスが依存する基盤となる物理リソースのコストなど、いくつかの要因が関係しています。詳細については、[料金](https://zilliz.com/pricing) を参照してください。

### 無料トライアルの終了後はどうなりますか？\{#what-happens-after-the-free-trial}

無料トライアルが終了しても、無料クラスターには引き続きアクセスできます。ただし、Serverless クラスターおよび Dedicated クラスター内のすべてのデータは Recycle Bin に移動され、30 日間保持されます。クラスターデータを安全に復元するには、支払い方法を設定してください。詳細については、[クレジット](/docs/credits) を参照してください。

### マーケットプレイスでの Zilliz Cloud の料金はどのくらいですか？\{#what-is-the-pricing-of-zilliz-cloud-on-marketplaces}

マーケットプレイスの価格は、[Zilliz Cloud の料金](https://zilliz.com/pricing) ページに記載されている定価と同じです。

アカウントエグゼクティブと割引について交渉済みの場合は、交渉後の価格が適用されます。

料金に関するご質問は、[営業担当者](http://zilliz.com/contact-sales) にお問い合わせください。

### クレジットを追加申請できますか？\{#can-i-apply-for-more-credits}

勤務先のメールアドレスでサインアップすると、組織に 30 日間有効な &#36;100 分の無料トライアルクレジットが付与されます。さらに &#36;100 分のクレジットを獲得するには、クレジットカードやマーケットプレイスのサブスクリプションなどの[支払い方法を追加](/docs/payment-billing)してください。支払い方法を追加すると、残りのトライアルクレジットの有効期間も 1 年に延長されます。

### 無料トライアルを延長できますか？\{#can-i-extend-my-free-trial}

はい、できます。Zilliz Cloud に登録すると、30 日間有効な &#36;100 分のクレジットが付与されます。[支払い方法を追加](/docs/payment-billing)すると、これらのクレジットの有効期間を 1 年に延長できます。



### さらに技術サポートを受けるにはどうすればよいですか？\{#how-can-i-get-further-technical-support}

Zilliz Cloud の[サポートポータル](https://support.zilliz.com/hc/en-us) でリクエストを送信してください。

### GitHub アカウントでサインアップできますか？\{#can-i-sign-up-with-my-github-account}

はい。ただし、GitHub アカウントには公開メールアドレスが必要です。登録する前に、GitHub のプロフィール設定に移動し、メールアドレスを公開してください。

### サインアップ時にメール認証コードが届きませんでした。どうすればよいですか？\{#during-signup-i-did-not-receive-the-email-verification-code-what-should-i-do}

認証ページで「Resend」をクリックしてください。それでも届かない場合は、迷惑メールフォルダーを確認してください。

### 登録に失敗したのはなぜですか？\{#why-did-my-registration-fail}

同じメールアドレスで既にアカウントをお持ちの可能性があります。代わりにログインを試してください。問題が解決しない場合は、[サポートにお問い合わせください](https://support.zilliz.com/)。

### Google または GitHub でサインアップする前に MFA を無効にする必要がありますか？\{#do-i-need-to-disable-mfa-before-signing-up-with-google-or-github}

はい。Google または GitHub アカウントでプロバイダー管理の MFA が有効になっている場合は、スムーズに登録できるよう、リンクする前に無効にしてください。その後、再度有効にできます。
