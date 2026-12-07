## Before you start

Before using a text embedding function, make sure the following prerequisites are met:

- **Choose an embedding model**

    Decide which embedding model to use, as this choice determines the embedding behavior and output format. See [Choose an embedding model](#Choose-an-embedding-model) for details.

- **Integrate with Voyage AI and get your integration ID**

    You must create a model provider integration with Voyage AI and get your integration ID before using any embedding models provided by it. See [Integrate with Model Providers](integrate-with-model-providers.md) for details.

- **Design a compatible collection schema**

    Plan your collection schema to include:

    - A text field (`VARCHAR`) for raw input text

    - A dense vector field whose data type and dimension match the selected embedding model

- **Prepare to work with raw text at insert and search time**

    With a text embedding function enabled, you insert and query raw text directly. Embeddings are generated automatically by the system.
