---
title: "download() | Cloud"
slug: /cloud-sdk/services/volumes/download
sidebar_label: "download()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Download a single volume file or recursive directory prefix to local disk. | Cloud"
sidebar_position: 483
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# download()

Download a single volume file or recursive directory prefix to local disk.

Accepts either ``download(volume_name, remote_path, dest)`` or
``download("volume://<volume_name>/<path>", dest)``.

## Request syntax\{#request-syntax}

```python
download(
    volume_name: str,
    remote_path: str | os.PathLike[str],
    dest: str | os.PathLike[str] | None = None,
    recursive: bool = False,
    overwrite: bool = True,
    chunk_size: int = 65536,
    expire_seconds: int | None = None,
    timeout: float | tuple[float, float] | None = None,
) -> Path | list[Path]
```

**PARAMETERS:**

- **volume_name** (*str*) -

    **[REQUIRED]**
- **remote_path** (*str | os.PathLike[str]*) -

    **[REQUIRED]**
- **dest** (*str | os.PathLike[str] | None*) -
- **recursive** (*bool*) -
- **overwrite** (*bool*) -
- **chunk_size** (*int*) -
- **expire_seconds** (*int | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Path | list[Path]*
