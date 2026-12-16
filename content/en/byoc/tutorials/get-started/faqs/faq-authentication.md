---
title: "FAQ: Authentication | BYOC"
slug: /faq-authentication
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "This topic lists the possible issues that you may encounter while authenticating your identity on Zilliz Cloud and the corresponding solution. | BYOC"
type: origin
displayed_sidebar: default
token: cloud-faq-authentication
sidebar_label: "FAQ: Authentication"
sidebar_position: 11
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/faq-authentication/source.md"

---

# FAQ: Authentication

This topic lists the possible issues that you may encounter while authenticating your identity on Zilliz Cloud and the corresponding solution.

## Contents\{#contents}

- [What can I do if I forget the password used to connect to my Zilliz Cloud cluster?](#what-can-i-do-if-i-forget-the-password-used-to-connect-to-my-zilliz-cloud-cluster)
- [Why was I signed out of the Zilliz Cloud console?](#why-was-i-signed-out-of-the-zilliz-cloud-console)

## FAQs\{#faqs}


In BYOC deployments, use a colon-separated username and password of the target cluster, like `username:password`, as the authentication token when calling data-plane RESTful API endpoints.


### What can I do if I forget the password used to connect to my Zilliz Cloud cluster?\{#what-can-i-do-if-i-forget-the-password-used-to-connect-to-my-zilliz-cloud-cluster}



If you forget your password, you can reset the password. However, if you forget the password of the default user, you can create a new user with a new password. Please refer to [Cluster Credentials (Console)](/docs/byoc/cluster-credentials) and [Cluster Credentials (Console)](/docs/byoc/cluster-credentials) for more details.


### Why was I signed out of the Zilliz Cloud console?\{#why-was-i-signed-out-of-the-zilliz-cloud-console}



For security, your Zilliz Cloud console session expires after 6 hours of inactivity. If your session expires, sign in again to continue using the console. For details, refer to [Console sessions](/docs/byoc/email-accounts).

