---
title: "FAQ: Authentication"
description: "This topic lists the possible issues that you may encounter while authenticating your identity on Zilliz Cloud and the corresponding solution."
---

# FAQ: Authentication

This topic lists the possible issues that you may encounter while authenticating your identity on Zilliz Cloud and the corresponding solution.

## Contents

- [What can I do if I forget the password used to connect to my Zilliz Cloud cluster?](#what-can-i-do-if-i-forget-the-password-used-to-connect-to-my-zilliz-cloud-cluster)
- [Why was I signed out of the Zilliz Cloud console?](#why-was-i-signed-out-of-the-zilliz-cloud-console)

## FAQs

<include target="paas">

In BYOC deployments, use a colon-separated username and password of the target cluster, like `username:password`, as the authentication token when calling data-plane RESTful API endpoints.

</include>

### What can I do if I forget the password used to connect to my Zilliz Cloud cluster?{#what-can-i-do-if-i-forget-the-password-used-to-connect-to-my-zilliz-cloud-cluster}

<include target="saas">

If you forget your password, you can reset the password. However, if you forget the password of the default user, you can create a new user with a new password. Please refer to [Cluster Credentials (Console)](/docs/cluster-credentials) and [Cluster Credentials (Console)](/docs/cluster-credentials) for more details.

</include>

<include target="paas">

If you forget your password, you can reset the password. However, if you forget the password of the default user, you can create a new user with a new password. Please refer to [Cluster Credentials (Console)](/docs/byoc/cluster-credentials) and [Cluster Credentials (Console)](/docs/byoc/cluster-credentials) for more details.

</include>

### Why was I signed out of the Zilliz Cloud console?{#why-was-i-signed-out-of-the-zilliz-cloud-console}

<include target="saas">

For security, your Zilliz Cloud console session expires after 6 hours of inactivity. If your session expires, sign in again to continue using the console. For details, refer to [Console sessions](/docs/email-accounts).

</include>

<include target="paas">

For security, your Zilliz Cloud console session expires after 6 hours of inactivity. If your session expires, sign in again to continue using the console. For details, refer to [Console sessions](/docs/byoc/email-accounts).

</include>
