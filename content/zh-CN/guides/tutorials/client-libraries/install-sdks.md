---
title: "安装 SDK | Cloud"
slug: /install-sdks
sidebar_label: "安装 SDK"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "本文介绍如何安装 Milvus SDK，以连接到 Zilliz Cloud 集群。 | Cloud"
type: origin
token: zh-install-sdks
sidebar_position: 0
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/localized-docs/zh-CN/guides/pages/install-sdks/source.md"
displayed_sidebar: default

---

import Admonition from '@theme/Admonition';

# 安装 SDK

本文介绍如何安装 Milvus SDK，以连接到 Zilliz Cloud 集群。

Zilliz Cloud 提供托管式 Milvus 向量数据库服务。您可以按需安装以下语言的 SDK 以连接到集群：[Python](./install-sdks#install-pymilvus-python-sdk)、[Java](./install-sdks#install-java-sdk)、[Go](./install-sdks#install-go-sdk)、[Node.js](./install-sdks#install-nodejs-sdk)、[C++](./install-sdks#install-cpp-sdk) 或 [Rust](./install-sdks#install-rust-sdk)。

<Admonition type="info" title="说明">

- Zilliz Cloud 会定期将您的集群升级到可兼容的最新版本。更多信息，请参见[设置运维窗口](./organization-settings)。升级后如果您无法使用最新版本的 SDK 连接到集群，请按照提示降级 SDK 到其他可兼容版本。运维完成后，我们会发送邮件通知，之后您便可以安全地升级 SDK。

- 下列所有 SDK 均提供了稳定版和 Beta 版，分别对应稳定版和 Beta 版集群。如果您将集群升级到了 Beta 版本，请同步升级您的 SDK 版本。

</Admonition>

## SDK 兼容性\{#sdk-compatibility}

下表罗列了各个 Milvus 版本对应的兼容 SDK 版本。

| **SDK** | **Milvus 3.0.x** | **Milvus 2.6.x** | **Milvus 2.5.x** |
| --- | --- | --- | --- |
| **Python SDK** | `3.0.3` | `2.6.17` | `2.5.18` |
| **Node.js SDK** | `3.0.6` | `2.6.17` | `2.5.13` |
| **Java SDK** | `3.0.12` | `2.6.24` | `2.5.15` |
| **Go SDK** | `3.0.0` | `2.6.5` | `2.5.6` |
| **C++ SDK** | `3.0.4` | `2.6.6` | -- |
| **Rust SDK** | `3.0.3` | `2.6.1` | -- |

## 安装 PyMilvus：Python SDK\{#install-pymilvus-python-sdk}

PyMilvus 是 Milvus 的 Python SDK。您可以在 [GitHub](https://github.com/milvus-io/pymilvus) 上找到相关源代码。

<Admonition type="info" title="说明">

安装前，请确保您的 **Python** 版本在 **3.8** 以上。

</Admonition>

执行以下命令，安装 PyMilvus：

```bash
# Install or update PyMilvus to the latest v3.0.x
pip install --upgrade pymilvus==3.0.4

# Install the Model library for embedding operations (optional)
pip install pymilvus[model]

# Verify the installed version
python -c "from pymilvus import __version__; print(__version__)"
```

## 安装 Node.js SDK\{#install-nodejs-sdk}

要使用 Node.js SDK，建议您使用 `npm`（Node 包管理器）或 `yarn` 在项目中安装相关依赖。您可以在 [GitHub](https://github.com/milvus-io/milvus-sdk-node) 上找到相关源代码。

<Admonition type="info" title="说明">

安装前，请确保您的 **Node.js** 版本在 **14** 以上。

</Admonition>

```bash
npm install @zilliz/milvus2-sdk-node
# Alternatively,
yarn add @zilliz/milvus2-sdk-node

# Upgrade to the latest version
npm update @zilliz/milvus2-sdk-node
# Alternatively,
yarn upgrade @zilliz/milvus2-sdk-node

# Verify installation
npm list | grep @zilliz/milvus2-sdk-node
# or
yarn list | grep @zilliz/milvus2-sdk-node
```

您可以将 SDK 以 CommonJS 模块或 ES6 模块导入到项目中。一般而言，对于使用`npm init`创建的项目，可以将 SDK 以 CommonJS 模块导入；对于使用`npm init es6`创建的项目，可以将 SDK 以 ES6 模块导入。

```javascript
// Import the SDK as a CommonJS module
const { MilvusClient } = require("@zilliz/milvus2-sdk-node")

// Import the SDK as an ES6 module
import { MilvusClient } from "@zilliz/milvus2-sdk-node"
```

## 安装 Java SDK\{#install-java-sdk}

您可以使用 Apache Maven 或 Gradle / Grails 下载 Java SDK。您可以在 [GitHub](https://github.com/milvus-io/milvus-sdk-java) 找到相关源代码。

- Apache Maven

    只需将以下依赖项添加到 **`pom.xml`**：

    ```xml
    <!-- Install the Java SDK compatible with Milvus v3.0.x -->
    <dependency>
        <groupId>io.milvus</groupId>
        <artifactId>milvus-sdk-java</artifactId>
        <version>3.0.15</version>
    </dependency>
    <!-- Optional: to use BulkWriter, also add -->
    <dependency>
        <groupId>io.milvus</groupId>
        <artifactId>milvus-sdk-java-bulkwriter</artifactId>
        <version>3.0.15</version>
    </dependency>
    ```

- Gradle / Grails

    在 Shell 中执行以下命令：

    ```bash
    # Install the Java SDK compatible with Milvus v3.0.x
    implementation 'io.milvus:milvus-sdk-java:3.0.15'
    # Optional: to use BulkWriter, also add
    implementation 'io.milvus:milvus-sdk-java-bulkwriter:3.0.15'
    ```

如果您的集群兼容 **Milvus v3.0.x** 的公测版本，请将上述版本号由 `2.6.24` 修改为 `3.0.8`。

## 安装 Go SDK\{#install-go-sdk}

您可以通过 `go get` 安装 Go SDK。您可以在 [GitHub](https://github.com/milvus-io/milvus-sdk-go) 找到相关源代码。

```bash
# Install the Go SDK compatible with Milvus v3.0.x
go get -u github.com/milvus-io/milvus/client/v3
```

如果您的集群兼容 **Milvus v3.0.x** 的公测版本，请将上述版本号由 `2.6.5` 修改为 `3.0.0-beta`。

## 安装 C++ SDK\{#install-cpp-sdk}

您可以参考如下命令安装 C++ SDK。您可以在 [GitHub](https://github.com/milvus-io/milvus-sdk-cpp) 找到相关源代码。

```shell
# Install the C++ SDK (Milvus 3.0.x, release v3.0.4) from source
git clone https://github.com/milvus-io/milvus-sdk-cpp.git
cd milvus-sdk-cpp
git checkout v3.0.4
bash scripts/install_deps.sh
make

# install the sdk
make install       # install to /usr/local
```

```shell
# Install the C++ SDK (Milvus 3.0.x, release v3.0.4) with Conan
conan install . --build=missing -s build_type=Release
cmake --preset conan-release
cmake --build build/Release
```

```shell
# Alternative: consume the published C++ SDK package via Conan
# Add the Milvus Conan remote first (one-time)
conan remote add milvus-artifactor \
  https://milvus01.jfrog.io/artifactory/api/conan/default-conan-local2 \
  --force --allowed-packages "milvus-sdk-cpp/*"
conan install --requires="milvus-sdk-cpp/3.0.4@milvus/dev" --build=never
```

您也可以在 [GitHub Releases 页面](https://github.com/milvus-io/milvus-sdk-cpp/releases/tag/v3.0.4)下载对应平台的预编译二进制包（文件名格式为 `libmilvus-3.0.4-<arch>-<OS>.deb`、`.rpm` 或 `.tar.gz`）。

## 安装 Rust SDK\{#install-rust-sdk}

要使用 Milvus 的 Rust SDK，请通过 [Cargo](https://crates.io/crates/milvus-sdk-rust) 安装。您可以在 [GitHub](https://github.com/milvus-io/milvus-sdk-rust) 找到相关源代码。

```shell
# Add the Rust SDK to your Cargo.toml
[dependencies]
milvus-sdk-rust = "3.0.3"
```
