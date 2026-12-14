---
title: "管理服务账号 | Cloud"
slug: /manage-service-accounts
sidebar_label: "管理服务账号"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "本文介绍如何在 Zilliz Cloud 中创建和管理服务账号。 | Cloud"
type: origin
token: zh-manage-service-accounts
sidebar_position: 79
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/localized-docs/zh-CN/guides/pages/manage-service-accounts/source.md"
displayed_sidebar: default

---

import Admonition from '@theme/Admonition';
import Procedures from '@site/src/components/Procedures';

# 管理服务账号

本文介绍如何在 Zilliz Cloud 中创建和管理服务账号。

## 概览\{#overview}

服务账号是供应用程序或自动化工作负载使用的非人类身份。分配给服务账号的角色决定其对 Zilliz Cloud 资源的访问权限。API Key 用于验证服务账号的身份，并共享该服务账号的访问权限。有关创建和轮换 API Key 的详细信息，请参阅 [API 密钥](./manage-api-keys)。

<Admonition type="info" title="说明">

要创建或管理服务账号，您需要拥有相应组织或项目中的服务账号管理、角色分配和 API Key 管理权限。

</Admonition>

## 创建服务账号\{#create-a-service-account}

您可以在组织级别或项目级别创建服务账号。组织级服务账号可以分配给所选项目；项目级服务账号在当前项目中创建，无法分配给其他项目。

### 创建组织级服务账号\{#create-an-organization-service-account}

当应用程序需要组织级访问权限或需要访问一个或多个项目时，可以创建组织级服务账号。下图显示了基本设置和用途选择。

![HhvKwuqf3hRawXbQAq0cShCinIf](https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/HhvKwuqf3hRawXbQAq0cShCinIf.png)

<Procedures>

1. 登录 Zilliz Cloud 控制台，进入目标组织。

1. 单击**访问控制**，切换至**服务账号**页签。

1. 单击**+ 服务账号**。

1. 输入**名称**，并按需输入**描述**。

1. 根据所需访问权限选择用途。

    如需组织级管理权限，选择相应的组织级管理选项。

    如需项目级访问权限，选择**项目管理和数据访问**。对于项目级访问，单击**下一步**，选择项目，并按需为各项目分配项目角色。您可以立即分配角色，也可以稍后由项目管理员分配。

1. 检查设置，然后单击**创建**。

</Procedures>

<Admonition type="info" title="说明">

仅授予工作负载所需的访问权限。更改服务账号的角色会影响使用该账号现有 API Key 的应用程序。

</Admonition>

### 创建项目级服务账号\{#create-a-project-service-account}

当应用程序仅需要访问当前项目时，可以创建项目级服务账号。下图显示了项目级创建表单。

![YYDEwHe0ThAXDZbZa2vceEGFnlf](https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/YYDEwHe0ThAXDZbZa2vceEGFnlf.png)

<Procedures>

1. 登录 Zilliz Cloud 控制台，打开目标项目。

1. 单击**访问控制**，切换至**服务账号**页签。

1. 单击**+ 服务账号**。

1. 输入**名称**，并按需输入**描述**。

1. 在**为当前项目分配角色**下，选择适合工作负载的项目角色。

1. 单击**创建**。

</Procedures>

<Admonition type="info" title="说明">

在项目中创建的服务账号仅限于该项目，之后无法分配给其他项目。

</Admonition>

## 管理服务账号\{#manage-service-accounts}

### 查看服务账号\{#view-service-accounts}

您可以在服务账号列表中查看账号状态、访问权限、API Key 和创建详情。

![Jp2Ywk9tIh5RDVbp781cBWuZn0b](https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/Jp2Ywk9tIh5RDVbp781cBWuZn0b.png)

<Procedures>

1. 登录 Zilliz Cloud 控制台，打开组织或目标项目。

1. 单击**访问控制**，选择**服务账号**页签。

1. 使用搜索框或筛选条件查找服务账号，查看其状态、角色、项目访问权限、创建级别和其他详情。

1. 如需查看关联的 API Key，单击 **API Key** 列中的数字。

</Procedures>

### 编辑服务账号\{#edit-a-service-account}

当服务账号的描述或访问权限需要变更时，可以编辑该账号。可修改的设置取决于您的权限和服务账号的创建级别。

![QOuUw3DEYh4EijbMavjcCVTRnmb](https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/QOuUw3DEYh4EijbMavjcCVTRnmb.png)

<Procedures>

1. 在组织或项目中进入**访问控制**，选择**服务账号**页签。

1. 找到目标服务账号，单击**操作**列中的**编辑**。

1. 修改可用设置。如需更改访问权限，请选择适当的用途，并在适用时配置项目角色。

1. 检查更改，然后单击**保存**。

</Procedures>

<Admonition type="info" title="说明">

服务账号的访问权限变更会应用于其现有的有效 API Key。更改角色或项目访问权限前，请检查使用该账号的工作负载。

</Admonition>

### 禁用或启用服务账号\{#disable-or-enable-a-service-account}

禁用服务账号后，其 API Key 将无法通过身份验证。重新启用后，仍然有效的 Key 可以继续使用。

![ZpnGwjt8Bh659vbF3VWc6hw1ng9](https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/ZpnGwjt8Bh659vbF3VWc6hw1ng9.png)

<Procedures>

1. 进入**访问控制**，选择**服务账号**页签。

1. 找到目标服务账号，单击**操作**列中的**...**。

1. 根据需要选择**禁用**或**启用**，并按照提示确认。

</Procedures>

可用操作取决于您的权限和服务账号的创建级别。

### 删除服务账号\{#delete-a-service-account}

当不再需要服务账号时，可以将其删除。

删除服务账号前，您需要先删除其所有关联的 API Key。

![GkuQwq2mIhvUFfbZvpjcyj6inCd](https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/GkuQwq2mIhvUFfbZvpjcyj6inCd.png)

<Procedures>

1. 进入**访问控制**，选择**服务账号**页签。

1. 找到目标服务账号，单击**操作**列中的**...**。

1. 选择**删除**。如果该操作不可用，请先满足控制台显示的前置条件。

1. 检查并确认删除操作。

</Procedures>

<Admonition type="info" title="说明">

删除服务账号会使其关联凭证失效，并可能中断使用这些凭证的应用程序。删除前，请确认依赖该账号的工作负载已切换到其他身份。

</Admonition>

## 存量自定义 API Key\{#existing-customized-api-keys}

系统会自动为每个存量自定义 API Key 都创建一个对应的服务账号。某些历史角色组合可能无法在新的服务账号界面中编辑。如需创建替代的服务账号，请先检查现有访问权限，并按照控制台提示操作。
