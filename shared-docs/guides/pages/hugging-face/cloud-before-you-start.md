## Model compatibility

To use a Hugging Face model with the Text Embedding Function, the model must have the [Feature Extraction](https://huggingface.co/docs/inference-providers/tasks/feature-extraction#api-specification) capability and successfully return embeddings through the configured [`hf-inference`](https://huggingface.co/docs/inference-providers/providers/hf-inference) integration. The Function output field must be a `FLOAT_VECTOR` field whose `dim` matches the model's embedding dimension.

The following models passed compatibility testing with Zilliz Cloud on the listed date.

| Model | Capability | Dimension | Last tested |
| --- | --- | --- | --- |
| [`BAAI/bge-m3`](https://huggingface.co/BAAI/bge-m3) | Feature Extraction | 1024 | 2026-07-27 |
| [`BAAI/bge-large-zh-v1.5`](https://huggingface.co/BAAI/bge-large-zh-v1.5) | Feature Extraction | 1024 | 2026-07-27 |
| [`BAAI/bge-large-en-v1.5`](https://huggingface.co/BAAI/bge-large-en-v1.5) | Feature Extraction | 1024 | 2026-07-27 |
| [`BAAI/bge-small-en-v1.5`](https://huggingface.co/BAAI/bge-small-en-v1.5) | Feature Extraction | 384 | 2026-07-27 |
| [`dragonkue/snowflake-arctic-embed-l-v2.0-ko`](https://huggingface.co/dragonkue/snowflake-arctic-embed-l-v2.0-ko) | Feature Extraction | 1024 | 2026-07-27 |
| [`upskyy/bge-m3-korean`](https://huggingface.co/upskyy/bge-m3-korean) | Feature Extraction | 1024 | 2026-07-27 |

<div class="alert note">

This table is not an exhaustive list of compatible models. Models not listed may still be compatible with the integration.

Compatibility results reflect testing on the listed date. Zilliz Cloud does not control whether a model remains available through [`hf-inference`](https://huggingface.co/docs/inference-providers/providers/hf-inference) or meets your stability, latency, and output-quality requirements. Zilliz Cloud does not commit to regularly retesting historical results. Verify the selected model on Hugging Face and evaluate it for your workload before using it in production.

</div>

## Before you start

Before using Hugging Face text embedding:

- Create a Hugging Face model provider integration and copy its integration ID. Set **Provider** to `hf-inference`. For instructions, see [Integrate with Model Providers](integrate-with-model-providers.md).

- Open the model's Hugging Face page and check the **Inference Providers** section. Verify that `hf-inference` currently serves the model for the `feature-extraction` task.

- Check the model's output dimension. The Function output field must be a `FLOAT_VECTOR` field whose `dim` matches the model output. Custom output dimensions are not supported.

The examples use `BAAI/bge-small-en-v1.5`, which produces 384-dimensional embeddings through `hf-inference` at the time of writing. The model is used only to demonstrate the configuration and is not a Zilliz Cloud recommendation or certification.
