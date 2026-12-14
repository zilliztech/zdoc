---
title: "API 密钥 | Cloud"
slug: /manage-api-keys
sidebar_label: "API 密钥"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "API 密钥用于验证向 Zilliz Cloud 发送请求的用户和应用程序的身份。本文介绍可用的密钥类型以及如何管理这些密钥。 | Cloud"
type: origin
token: zh-manage-api-keys
sidebar_position: 107
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/localized-docs/zh-CN/guides/pages/manage-api-keys/source.md"
displayed_sidebar: default

---

import Admonition from '@theme/Admonition';
import Procedures from '@site/src/components/Procedures';

# API 密钥

API 密钥用于验证向 Zilliz Cloud 发送请求的用户和应用程序的身份。本文介绍可用的密钥类型以及如何管理这些密钥。

## 概览\{#overview}

个人 API 密钥代表某个用户，并继承该用户的访问权限。

服务账号 API 密钥用于以服务账号的身份验证应用程序。服务账号的角色决定其权限，该账号下的所有密钥共享这些权限。

对于应用程序和自动化工作负载，请使用服务账号 API 密钥。有关更多信息，请参阅 [管理服务账号](./manage-service-accounts)。

## 管理服务账号 API 密钥\{#manage-service-account-api-keys}

服务账号 API 密钥以其关联的服务账号身份进行身份验证。创建密钥之前，请先[创建服务账号](./manage-service-accounts#create-a-service-account)并授予所需的角色。

### 创建 API 密钥\{#create-an-api-key}

每个 API 密钥都属于一个服务账号。密钥显示时请及时保存；此后无法再次获取。

<Procedures>

1. 登录 Zilliz Cloud 控制台，打开目标组织或项目。

1. 单击**访问控制**，切换至**服务账号**页签。

1. 找到目标服务账号，单击 **API 密钥** 列中的数字。

    ![LapJwUVrwhrfuUbg2AJc5BXBnBc](https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/LapJwUVrwhrfuUbg2AJc5BXBnBc.png)

1. 创建 API 密钥，并根据需要设置其名称和有效期。

    ![GKrRwrPr6haYtFb0s9CcuMwCnse](https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/GKrRwrPr6haYtFb0s9CcuMwCnse.png)

1. 复制或下载 密钥，并将其安全保存。

    ![QGYVbcd18oLIaHx7w8CcESPMnjb](https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/qgyvbcd18oliahx7w8ccespmnjb.png "QGYVbcd18oLIaHx7w8CcESPMnjb")

</Procedures>

### 查看 API 密钥详情\{#view-api-key-details}

![LEX3wVVIShUQSZbC8cucYZnmnyb](https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/LEX3wVVIShUQSZbC8cucYZnmnyb.png)

<Procedures>

1. 在**服务账号**页签中找到目标服务账号。

1. 单击 **API 密钥** 列中的数字，打开该账号的 API 密钥列表。

1. 查看 密钥 的可用详情和状态。

    ![P8nZbnaBdoHjcxxCKHGcB0XTnGU](https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/p8nzbnabdohjcxxckhgcb0xtngu.png "P8nZbnaBdoHjcxxCKHGcB0XTnGU")

</Procedures>

<Admonition type="info" title="说明">

密钥仅在创建时显示，无法从列表中再次获取。

</Admonition>

### 轮换 API 密钥\{#rotate-an-api-key}

删除当前密钥之前，请先创建新密钥，以便应用程序在不中断服务的情况下完成切换。

<Procedures>

1. 在同一个服务账号下创建新的 API 密钥并保存。

1. 更新使用当前密钥的应用程序，使其使用新密钥。

1. 验证应用程序能够使用新密钥正常运行。

1. 所有依赖的应用程序都完成切换后，删除旧密钥。

</Procedures>

两个密钥在有效期内均使用该服务账号的权限。删除旧密钥后，仍在使用它的应用程序将无法继续使用该密钥。

### 删除 API 密钥\{#delete-an-api-key}

删除密钥前，请确认没有应用程序仍在依赖该密钥。

<Procedures>

1. 打开服务账号的 API 密钥 列表。

    ![JWcQwROLDhs87MbtlKecnI4Enbd](https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/JWcQwROLDhs87MbtlKecnI4Enbd.png)

1. 找到目标 密钥，选择**删除**操作。

    ![KtGNbonr3oaA6ZxAjl7cLkUdn7f](https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/ktgnbonr3oaa6zxajl7clkudn7f.png "KtGNbonr3oaA6ZxAjl7cLkUdn7f")

1. 查看警告信息并确认删除。

</Procedures>

<Admonition type="warning" title="警告">

使用已删除密钥的应用程序将无法再通过该密钥进行身份验证。

</Admonition>

## 管理个人 API 密钥\{#manage-your-personal-api-key}

个人 API 密钥与您的用户账号绑定，并继承您的访问权限。

新用户可以在需要时创建个人 API 密钥；系统不会自动创建。

对于生产环境中的应用程序，请使用服务账号 API 密钥。

### 创建个人 API 密钥\{#create-a-personal-api-key}

![PLpwbdEUOoa0icxH9e6ceWz7nbc](https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/plpwbdeuooa0icxh9e6cewz7nbc.png "PLpwbdEUOoa0icxH9e6ceWz7nbc")

<Procedures>

1. 登录 Zilliz Cloud 控制台，打开您的组织。

1. 单击**访问控制**，选择**个人密钥**页签。

1. 单击 **+ 创建我的个人密钥**。

1. 复制您的密钥。

</Procedures>

### 查看个人 API 密钥详情\{#view-personal-api-key-details}

打开个人密钥设置，查看可用的元数据。

![XCQGb9tEDo69B7xO8MActMnQnab](https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/xcqgb9tedo69b7xo8mactmnqnab.png "XCQGb9tEDo69B7xO8MActMnQnab")

<Procedures>

1. 登录 Zilliz Cloud 控制台，打开您的组织。

1. 单击**访问控制**，选择**个人密钥**页签。

1. 单击**操作**列中的 **...**。

1. 单击**查看详情**。

</Procedures>

### 重置个人 API 密钥\{#reset-a-personal-api-key}

如需替换个人密钥，请在个人密钥设置中使用重置操作，并更新使用旧密钥的工具或应用程序。

<Procedures>

1. 登录 Zilliz Cloud 控制台，打开您的组织。

1. 单击**访问控制**，选择**个人密钥** 页签。

1. 单击**操作**列中的 **...**。

1. 单击**重置**。

    ![AhDdb56yCoBm8AxOTU0cuuMHnCg](https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/ahddb56ycobm8axotu0cuumhncg.png "AhDdb56yCoBm8AxOTU0cuuMHnCg")

1. 在对话框中输入“reset”，然后单击**重置**。

    ![QiDEbowgEoZWX9xGdDFcrQSqnLn](https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/qidebowgeozwx9xgddfcrqsqnln.png "QiDEbowgEoZWX9xGdDFcrQSqnLn")

</Procedures>

## 现有自定义 API 密钥\{#existing-customized-api-keys}

现有自定义 API 密钥会迁移至服务账号。现有密钥继续以其关联的服务账号身份进行身份验证，并使用该服务账号相应的访问权限。

某些历史组织角色与项目角色的组合可能无法在新界面中编辑。如果某个条目无法编辑，请检查其访问权限，并按照控制台提示创建替代服务账号。

## 常见问题\{#faq}

### 之后还能再次获取密钥吗？\{#can-i-retrieve-a-key-secret-later}

不能。请在密钥首次显示时将其保存。如果服务账号密钥丢失，请创建新密钥，更新依赖该密钥的应用程序，然后删除旧密钥。

### 服务账号的角色发生变化时会怎样？\{#what-happens-when-a-service-accounts-roles-change}

该账号下的有效密钥仍以同一账号的身份进行身份验证，并使用更新后的访问权限。更改权限前，请检查使用该账号的所有工作负载。

### 可以在生产环境中使用个人 API 密钥吗？\{#can-i-use-my-personal-api-key-in-production}

对于生产环境中的应用程序，请使用服务账号 API 密钥。个人密钥与个人绑定，当该用户离开组织时，可能会失去访问权限。
