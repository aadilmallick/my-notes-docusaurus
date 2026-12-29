## Local LLMs basics

### How local models work

- **Load weights:** A runtime reads compressed parameters (and optional multimodal projectors) from disk into VRAM or unified RAM.
    
- **Prefill (prompt ingestion):** Your text, images, or video frames are tokenized and passed through the model in parallel to build the **KV cache** (caching $K$ and $V$ matrix calculations on a token to save computation)
    
- **Decode (token generation):** The model predicts one token at a time autoregressively, reusing cached keys/values so it doesn't recompute prior history from scratch.
    
- **Sampling & reasoning:** Logits are filtered using settings like `temperature`, `top_p`, `top_k`, and (for thinking models) a reasoning budget before streaming text back.

### Memory



> [!NOTE]
> **VRAM vs. System RAM vs. Unified Memory:** Discrete GPUs have fast **VRAM**; CPUs use **RAM**; Apple Silicon shares **unified memory** between CPU and GPU. Offloading layers to RAM/SSD slows generation.

Hardware for running local LLMs on VRAM is measured in terms of its memory capacity and its memory bandwidth.

- **memory capacity**: decides how big the model you can run is, and includes these components:
	- **model size**: how many parameters the model has.
	- **context length**: the token capacity for the context, where 32K tokens = 4GB.
- **memory bandwidth**: memory bandwidth refers to how fast you can process a certain amount of memory per second, measured in GB/s. It decides token speed for a model.
	- **input token speed**: how fast a model processes input tokens
	- **output token speed**: how fast a model processes input tokens


![](https://i.imgur.com/l2XFykR.jpeg)

> [!NOTE]
> Higher bandwidth memory means faster inference. Via faster input token speeds and faster output token speeds.

To reduce the memory capacity requirements for loading a model, we use these techniques:

- **quantization**: reduces model size via quantizing (rounding) parameters to a certain number of sigfigs.
#### Quantization

**quantization** is the idea of precision in model parameters, either letting each parameter have a floating point precision (more precise) or an integer precision (less precise). 

> [!NOTE]
>  **Quantization (QAT / PTQ):** Compressing weights from 16-bit down to 8-bit, 4-bit, 3-bit, or 2-bit to cut memory size and often speed up memory-bound decoding. 

Although it sounds like being more precise would lead to better results - which it does - it also adds up more space to download local models and requires more RAM.

Therefore we use quantization to round floating point numbers down to a certain number of decimal points, which maintains model performance somewhat with a tiny loss in accuracy, but granting huge memory savings:


![](https://i.imgur.com/2kXgEW3.jpeg)


Here are the different quantization levels:

- **BF16 / FP16:** original 16-bit floating-point formats used as high-precision baselines or for fine-tuning.
- **Q8**: quantized to 8 bits
- **Q6**: quantized to 8 bits
- **Q4**: sweet spot, quantized to 4 bits.

![](https://i.imgur.com/ykyIGIg.jpeg)

Then you have different techniques for executing the quantization, which goes by these abbreviations:

- `K`: uses K quant as the quantization algorithm, which determines how many parameters to keep exact and how many to round to integers, with different size levels abbreviated as `_K_S`, `_K_M`, `_K_L`,  and `_K_XL` respectively.


![](https://i.imgur.com/NxLUQjf.jpeg)

- `oQ`: quantization for MLX file formats.
- `UD`: unsloth-proprietary quantization technique for GGUF files.

> [!NOTE]
> - A model quantized with int4 quantization for parameters means each parameter is 4 bits, or 0.5 bytes, meaning a model with 2 billion parameters would only need 1GB of RAM.
> - A model with float32 quantization for parameters means each parameter is 32 bits, or 4 bytes, meaning a model with 2 billion parameters would need 8GB of RAM.


> [!NOTE]
> A good rule of thumb is that a 4-bit quantization means that every billion parameters leads to around 1/2 GB of memory usage.

> [!TIP]
> quantization allows us to achieve up to 1/2 or 1/4 cutting of RAM usage, while still having only a negligible difference in performance from the more precise unquantized models.


- **QAT** (Quantization-Aware Training) trains with quantization in mind
- **UD** (Unsloth Dynamic) quants selectively keep sensitive layers higher precision.
#### Offloading

**offloading** is the technique of loading a model's parameters between CPU, GPU, and RAM, in order to efficiently load a model in memory. 

- **full GPU offloading**: loading a model completely in unified memory or VRAM
	- **Pros:** Delivers the fastest token generation and smoothest responses because dense model computations stay inside high-bandwidth GPU/unified memory without waiting on slower transfers ([15:43](https://www.youtube.com/watch?t=943s)-[16:04](https://www.youtube.com/watch?t=964s)).
	- **Cons:** Strictly capped by your available VRAM or unified memory pool, meaning models that exceed that limit plus context overhead cannot run this way ([14:45](https://www.youtube.com/watch?t=885s)-[15:06](https://www.youtube.com/watch?t=906s), [16:07](https://www.youtube.com/watch?t=967s)-[16:15](https://www.youtube.com/watch?t=975s)).
- **partial GPU offloading**: loading a model between unified memory, VRAM, and CPU RAM memory in SSD, but a drawback of partial offloading is that model performance becomes worse, even if memory use is more efficient. 
	- **Pros:** Lets you run larger models than your GPU memory alone could hold by spilling excess capacity into system RAM or storage (such as splitting between memory and an SSD) ([16:07](https://www.youtube.com/watch?t=967s)-[16:17](https://www.youtube.com/watch?t=977s)).
	- **Cons:** Noticeably slows down inference speed because data must move across slower memory buses or storage paths ([16:07](https://www.youtube.com/watch?t=967s)-[16:21](https://www.youtube.com/watch?t=981s)).

> [!NOTE]
> **Full GPU offloading** keeps the entire model and its active context in fast GPU memory (or Mac unified memory) for maximum generation speed, while **partial offloading** splits the workload across fast GPU memory and slower system memory or storage (such as CPU RAM or an SSD) so larger models can run

#### Model size

General rule of thumb is that models below 10B parameters tend to be dumb and fail at tool use and coding.

![](https://i.imgur.com/5PpokH8.jpeg)


#### Context

For local models, each token in context takes about 128 kilobytes of memory, so 32K token context adds 4GB in VRAM.

A general rule is that the max context window size of a model has as much memory as about 50% of the model's memory just based on model size.


![](https://i.imgur.com/a9MnACp.jpeg)



### performance

#### KV cache

- **KV Cache:** Stored key/value attention tensors for past tokens. It grows with context length and batch size, often becoming the surprise memory bottleneck on long prompts.
- **GQA (Grouped-Query Attention):** Shares fewer key/value heads across query heads to shrink KV-cache size.

Just as models can and their weights can be quantized, so too can the KV cache be quantized, which leads to different ways to optimize it. The KV cache has these levels of precision:

- **Higher precision (16-bit / F16):** Keeps weights or KV cache closer to their original fidelity and largest memory footprint, preserving maximum accuracy
- **Mid-to-high quantization (6-bit / Q6 and Q8):** Uses more bits than 4-bit to retain stronger accuracy for coding or long context while still reducing size compared to unquantized formats
- **4-bit / Q4 (default sweet spot):** Compresses models significantly—such as shrinking a 12.6 GB model down to around 4.5 GB in the video's example—as a practical default when memory is limited, though lower precision can cause occasional coding mistakes or hazier recall over long chats

By default, the **KV cache** stores attention states for your conversation history in higher precision (**F16**), which takes up significant memory as context grows

Quantizing the KV cache in LM Studio to lower bit widths like **Q8** or **Q4** shrinks each token's memory footprint so you can fit a much larger context window within the same memory budget

> [!NOTE]
> How KV cache affects context memory
> ***
> Context length adds extra memory on top of the model's base weights to store your conversation history, tool calls, and retrieved text in the **KV cache**.
> 
> 
> Lowering KV cache precision (such as from **F16** to **Q8** or **Q4**) shrinks memory needed for context so you can fit a larger context window within tight memory limits, though going too low can slightly reduce recall accuracy over long chats

> [!WARNING]
> **Trade-off with accuracy:** Pushing KV cache quantization lower than **Q4** is generally discouraged because memory recall accuracy over long conversations can degrade

#### Speculative decoding

**Speculative Decoding / Drafter (e.g., DFlash-2):** A smaller draft model proposes multiple tokens ahead, and the main model verifies them in parallel to boost throughput.


![](https://i.imgur.com/SRN8RZI.jpeg)


#### Other

- **Sliding Window vs. Global/Full Attention:** Local layers attend only to a recent window (e.g., 2,048 tokens) to save memory; global layers attend across the full sequence.
    
- **RoPE:** Rotary Position Embeddings that encode token positions.

    
- **Bandwidth-bound vs. Compute-bound:** Single-user token decoding is usually **memory-bandwidth-bound** (waiting to read weights), while large prefills/batches are more **compute-bound**.

### MoE models

mixture of expert models are like the deep seek family of models where only a small number and percentage of parameters are active at any given point, which makes it more memory efficient, and it chooses which parameters to activate by assigning the "expert" parameter connections to be activated.

So let's dissect the below model:

- **how to tell if a model is a MoE model**: If a model has something like A3B after it, that means that it has active only 3 billion parameters for the expert.
- **GPU offload vs CPU offload**: For a mixture of experts model, you want to max out the GPU offload and also offload maybe 30/40 of the less important mixture of expert layers into the CPU to keep the model as fast as possible.

![](https://i.imgur.com/d4qOXdv.jpeg)

So something like Qwen4-35B-A3B in reality has a fast token speed because it only has active 3 billion parameters at any time, instead of everything in memory.
### Looped models

#### Looped vs MoE models

Inkling 2 mini and GLM 5.4 are examples of new looped transformers, which use a different architecture.

While both [Qwen4-35B-A3B](https://huggingface.co/Qwen/Qwen4-35B-A3B) and [Inkling 2 Mini](https://thinkingmachines.ai/news/inkling-2-mini/) use Mixture-of-Experts (MoE) architectures with a small number of active parameters per token (~3B–3.5B), **Qwen4-35B-A3B is faster because it uses a single-pass architecture with built-in Multi-Token Prediction (MTP), whereas Inkling 2 Mini is a Looped Transformer that processes its middle layers three times per token**.

- **Inkling 2 Mini loops its core layers three times.** Even though it only has 24 physical layers (~26B total parameters), its middle 12 layers (layers 6–17) execute **three sequential passes** for every single generated token. That equals **48 effective layer visits per token**, meaning your MacBook's GPU must read weights from memory and compute attention/KV states three times over for those layers before outputting a single word.
- **[Qwen4-35B-A3B](https://www.google.com/search?ibp=oshop&prds=pvt:hg,pvo:29,mid:576462231806032098,imageDocid:5080063543681376786,gpcid:13953420835517814257,headlineOfferDocid:16698512937168347541,catalogid:8818085382118479140,productDocid:2067072171868465679,rds:PC_13953420835517814257%7CPROD_PC_13953420835517814257&q=product&sa=X&ved=2ahUKEwi50-6ih_mYAxUfElkFHZ_dLCAQxa4PeggIAggACBsQDA) runs a single pass.** It passes each token through its network once. On an Apple Silicon laptop, token generation speed is heavily limited by memory bandwidth (how fast weights move from unified memory to the GPU); doing three loops makes Inkling roughly 3x more memory-bandwidth-bound per token.
- **[Qwen4](https://www.google.com/search?ibp=oshop&prds=pvt:a,pvo:29,mid:576462581275686706,imageDocid:4179698327616853792,gpcid:7596196891172754155,headlineOfferDocid:13223583280101609429,catalogid:4494892139291620976,productDocid:18254199742878978207,rds:PC_7596196891172754155%7CPROD_PC_7596196891172754155&q=product&sa=X&ved=2ahUKEwi50-6ih_mYAxUfElkFHZ_dLCAQxa4PeggIAggACCYQBA) includes native Multi-Token Prediction (MTP).** Qwen4-35B-A3B ships with a built-in MTP head that drafts up to 3 tokens at once. On an M5 MacBook running a 4-bit quant, enabling MTP boosts generation speed by roughly 22% out of the box.
- **Inkling relies on an external drafter.** While Inkling 2 Mini supports a separate DSpark speculative drafter, many local runners (like default Ollama or standard GGUF setups) run it without the draft model loaded—or lack full MLX kernel optimization for its newer looped-layer architecture.
- **Inkling cannot turn off reasoning.** Inkling 2 Mini's reasoning effort is adjustable, but its minimum setting does not completely disable thinking tokens. It also tends to generate longer internal chains of thought before answering.
- **Qwen4 allows zero-reasoning mode.** [Qwen4-35B-A3B](https://www.google.com/search?ibp=oshop&prds=pvt:a,pvo:29,mid:576462581275686706,imageDocid:4179698327616853792,gpcid:7596196891172754155,headlineOfferDocid:13223583280101609429,catalogid:4494892139291620976,productDocid:18254199742878978207,rds:PC_7596196891172754155%7CPROD_PC_7596196891172754155&q=product&sa=X&ved=2ahUKEwi50-6ih_mYAxUfElkFHZ_dLCAQxa4PeggIAggACC8QBw) lets you toggle reasoning off completely, which eliminates hidden thinking tokens and cuts total wall-clock response time dramatically
- **[Qwen4](https://www.google.com/search?ibp=oshop&prds=pvt:a,pvo:29,mid:576462581275686706,imageDocid:4179698327616853792,gpcid:7596196891172754155,headlineOfferDocid:13223583280101609429,catalogid:4494892139291620976,productDocid:18254199742878978207,rds:PC_7596196891172754155%7CPROD_PC_7596196891172754155&q=product&sa=X&ved=2ahUKEwi50-6ih_mYAxUfElkFHZ_dLCAQxa4PeggIAggACDYQBA) uses lightweight state tracking.** Most of Qwen4's layers use linear/short-summary attention rather than full KV caches, alongside a ~20GB N-gram lookup table (Engram). With 48GB of unified memory, a 4-bit Qwen4 quant (~22–34GB) fits comfortably in RAM without swapping.
- **Inkling maintains separate KV caches per loop.** Every one of Inkling's 48 layer visits maintains its own separate KV and short-convolution state, increasing memory overhead as your conversation grows.

| Feature                   | [Qwen4-35B-A3B](https://www.google.com/search?ibp=oshop&prds=pvt:a,pvo:29,mid:576462581275686706,imageDocid:4179698327616853792,gpcid:7596196891172754155,headlineOfferDocid:13223583280101609429,catalogid:4494892139291620976,productDocid:18254199742878978207,rds:PC_7596196891172754155%7CPROD_PC_7596196891172754155&q=product&sa=X&ved=2ahUKEwi50-6ih_mYAxUfElkFHZ_dLCAQxa4PeggIAggACD0QAg) | Inkling 2 Mini                                          |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| **Total / Active Params** | ~35B total / ~3B–3.8B active (+20B N-gram)                                                                                                                                                                                                                                                                                                                                                         | ~26B total / ~3B–3.5B active                            |
| **Execution Style**       | **Single pass** per token                                                                                                                                                                                                                                                                                                                                                                          | **Looped** (middle layers run 3x; 48 layer visits)      |
| **Speculative Decoding**  | Built-in **MTP** (supported out of the box)                                                                                                                                                                                                                                                                                                                                                        | External **DSpark** drafter (often disabled by default) |
| **Reasoning Control**     | Can be **switched off** completely                                                                                                                                                                                                                                                                                                                                                                 | **Always on** (minimum setting still reasons)           |
| **Strength**              | High tokens/sec & fast long-context prefill                                                                                                                                                                                                                                                                                                                                                        | Higher reasoning depth per parameter                    |


### Inference layer

The inference layer portion is what is able to actually run the model weights to run inference on the local model, and consists of these components:

1. **file format**: GGUF and MLX file formats are wrappers around model weights that allow you to run inference on the weights.
2. **engine**: a service like llama.cpp or MLX which runs the file formats to run inference on the file.
3. **app**: an abstraction layer that calls the engine for you, although the engine can run inference directly.
	- These include LM studio or ollama

#### File formats

The base pytorch weights are stored in a `model.safetensor` file, and then for running inference we create two different file formats specialized for that:

- **GGUF**: a universal file format that can only be run on GGUF engines like llama.cpp 
- **MLX**: apple-silicon specific file format that can only be run via the MLX engine on Mac.

Each file format can only be run by the engine type that supports it:


![](https://i.imgur.com/WatydKe.jpeg)


These file formats are then uploaded to huggingface with many different variants, where different engines and apps can run the file formats.

here's an example of such a model weights file:

![](https://i.imgur.com/zMassUm.jpeg)


##### GGUF

GGUF runs on all OSs because it has an OS-agnostic way to split model layer computation in memory across the graphics card (VRAM) and normal memory (RAM):

- **full GPU offload**: model can fit entirely onto VRAM, so it's fast.
- **partial GPU offload**: The model was too large to fit entirely onto the GPU's VRAM, so instead it spills over into some of the normal system RAM, which causes the model to be slower and have slower tokens per second

> [!NOTE]
> Think of GGUF as the safe default for all OSs.

You also have these additional files:

- **mmproj:** Multimodal projector file paired with a GGUF LLM so runtimes can feed vision/image/video embeddings into the language model.
##### MLX

MLX is built to run as fast as possible on apple silicon, and is much faster than GGUF on macs.

> [!TIP]
> If you have apple, use the MLX versions because they save a couple of gigabytes in terms of model size.

##### NVFP4

These are NVIDIA proprietary file formats meant to run faster on NVIDIA GPUs.
#### Engine - llama.cpp

llama.cpp is a command-line tool that provides an engine for running GGUF file formats.

1. Install the cli:

```sh
curl -LsSf https://llama.app/install.sh | sh
```

2. Download and serve a model from hugging face over a localhost API:

```bash
llama serve -hf unsloth/Muse-Glimmer-1.5-30B-GGUF:UD-Q4_K_XL
```


### Apps

These are the apps available:

- **Ollama + Ollama desktop**: runs the ollama CLI, which is an app on top of llama.cpp
- **LLama CPP desktop**: desktop mac app for llama.cpp
- **LM studio**: runs GGUF and MLX files
- **OMLX**: runs GGUF and MLX files, but only on apple silicon
- **Nativ**: runs only MLX files, native mac app
- **Strata**: MoE-compatible app for running large models

### Harnesses

There are a few harnesses that work great with local models:

- **pi**: barebones harness that you can ask the harness itself to add onto.
- **deepseek harness**: the opensourced harness for deepseek.

## Lm studio

### Chat UI

In the chat UI, you can do the following:

- **attach MCP tools**: edit an `mcp.json` to attach MCP tools to the model
- **use RAG over documents**: turn on the `rag-v1` built-in plugin to allow RAG over large text documents.
- **code execution**: turn on the `js-code-sandbox` plugin to execute code in a JavaScript sandbox

#### MCP

In the chat UI, you can change the MCP settings for all models using an `mcp.json` file:


![](https://i.imgur.com/QpxKUa5.jpeg)

> [!TIP]
> Here's a pro tip. You can easily add MCP configuration to LM Studio by just having another agent like Claude Code or Codex do it for you since it wants it in a different format.

#### RAG


![](https://i.imgur.com/y2UzKqa.jpeg)

### Model performance

here are the steps to get the most out of your models:

1. Unload models if idle after a certain period of time and make sure context length is reasonable (64-128K) tokens


![](https://i.imgur.com/kDPt5yK.jpeg)
2.  Enable KV cache quantization and turn on flash attention. Quantize to 4 bits, which lets you add a lot more context.


![](https://i.imgur.com/vA68obQ.jpeg)

3. Enable speculative coding with MTP mode. This allows the model to guess the next tokens ahead of time, which increases tokens per second.


![](https://i.imgur.com/1vOFqwO.jpeg)

### CLI

- `lms ls`: lists all downloaded models
- `lms ps`: lists all currently loaded models in memory
- `lms load <model-id>`: loads a specific model
- `lms unload <model-id>`: unloads a specific model

**listing models**

Show all downloaded models using the `lms ls` command. You have 4 options to consider:

- `--llm`: lists only llm models
- `--json`: lists info in JSON
- `--detailed`: lists details info
- `--embeddings`: prints only embedding models

```
lms ls
```

Example output:

```
You have 47 models, taking up 160.78 GB of disk space.

LLMs (Large Language Models)                       PARAMS      ARCHITECTURE           SIZE
lmstudio-community/meta-llama-3.1-8b-instruct          8B         Llama            4.92 GB
hugging-quants/llama-3.2-1b-instruct                   1B         Llama            1.32 GB
mistral-7b-instruct-v0.3                                         Mistral           4.08 GB
zeta                                                   7B         Qwen2            4.09 GB

... (abbreviated in this example) ...

Embedding Models                                   PARAMS      ARCHITECTURE           SIZE
text-embedding-nomic-embed-text-v1.5@q4_k_m                     Nomic BERT        84.11 MB
text-embedding-bge-small-en-v1.5                     33M           BERT           24.81 MB
```


List only LLM models:

```
lms ls --llm
```

List only embedding models:

```
lms ls --embedding
```

Get detailed information about models:

```
lms ls --detailed
```

Output in JSON format:

```
lms ls --json
```

You can show all currently loaded models with `lms ps`.

Get the list in machine-readable format:

```
lms ps --json
```


**loading into memory**

Load a model into memory by running the following command:

```
lms load <model_key>
```

You can find the `model_key` by first running [`lms ls`](https://lmstudio.ai/docs/cli/ls) to list your locally downloaded models. You also have access to these options:


![](https://i.imgur.com/v3faHML.jpeg)

**unloading from memory**

Unload a single model from memory by running:

```
lms unload <model_key>
```

If no model key is provided, you will be prompted to select from currently loaded models.

To unload all currently loaded models at once:

```
lms unload --all
```

**Server CLI**

You use the `lms server start` command to start the LM studio server

- `lms server start`: starts server with default settings on port 1234
- `lms server start --port <port>`: starts server on specific port
- `lms server start --cors`: opens CORS for all web apps to access

You can use the `lms server stop` command to stop the LM studio server.

You use the `lms server status` command to see the status of the LM studio server

```bash
lms server start # start server
lms server status # get status
lms server stop # stop server
```

You also have these options:

![](https://i.imgur.com/EcHQo7l.png)

Get the status in machine-readable JSON format:

```
lms server status --json --quiet
```

Example output:

```json
{"running":true,"port":1234}
```

**seeing logs**

`lms log stream` allows you to inspect the exact input string that goes to the model.

```
lms log stream
```

Here would be the example output:


![](https://i.imgur.com/yr5QsPH.jpeg)


### APi server

You can hit API endpoints for models that your load onto the LM studio server, which runs on `localhost:1234`.

There are three different ways to run the LMS studio server and hit up the endpoints:

1. Basic rest API
2. Open AI SDK (compatibility version)
3. LM studio Python SDK
4. LM studio TS SDK

#### Open AI Compatibility

Using models with LM studio is completely compatible with the openAI sdk. All you have to do is to pass the `base_url` parameter and point that to the LM studio server endpoint, like so:

```python
from openai import OpenAI

client = OpenAI(
  base_url="http://localhost:1234/v1", # LM Studio endpoint on port 1234
  api_key="something-doesnt-matter", # doesn't matter, but should pass value
)
```

And here is an example showing just how simple and compatible the OpenAI SDK is to use with LM studio models

```python
from openai import OpenAI

client = OpenAI(
  base_url="http://localhost:1234/v1",
  api_key="something-doesnt-matter",
)

response = client.chat.completions.create(
  model="gemma-3-12b-it-qat",
  messages=[
    {
      "role": "system",
      "content": "You are a helpful and friendly assistant."
    },
    {
      "role": "user",
      "content": "What is the meaning of life?"
    }
  ],
  temperature=0.7,
)

print(response.choices[0].message.content)
```

#### LM studio TS sdk

fIrst install with this:

```bash
npm install @lmstudio/sdk --save
```

And here's a quickstart:

```ts
import { LMStudioClient } from "@lmstudio/sdk";
const client = new LMStudioClient();

const model = await client.llm.model("llama-3.2-1b-instruct");
const result = await model.respond("What is the meaning of life?");

console.info(result.content);
```

## Ollama

OLLama is a CLI tool for installing and running local models. Here is an example that automatically installs and runs llama 3.2

```bash
ollama run llama3.2
```

In fact, here's a list of all CLI commands you can run:

![](https://i.imgur.com/acwfO9j.jpeg)

### Basics
#### Running models

When chatting with ollama models, you have access to these slash commands:

```
Available Commands:
  /set            Set session variables
  /show           Show model information
  /load <model>   Load a session or model
  /save <model>   Save your current session
  /clear          Clear session context
  /bye            Exit
  /?, /help       Help for a command
  /? shortcuts    Help for keyboard shortcuts
```

Since you have to chat using the CLI in a purely text based ways, there are a few caveats to keep iin mind when trying to chat with OLLama:

- **multiline text**: ANy multiline text needs to be encased in triple double quotes
- **images**: To refer to images or files, you just write out the relative path to that file in your prompt. Any filepaths you refer to MUST MUST MUST be at the end of your prompt, after any text.
- **system message**: run the `/set system <message>` command to change the model's system message for the chat duration

**saving chats**

To save chats, you can use the `/save <chat-name>` and `/load <chat-name>` to load a chat. These commands save and load the chat respectively with the hyperparameters, chat history, and system message all set and saved.

**/show command**

```
Available Commands:
  /show info         Show details for this model
  /show license      Show model license
  /show modelfile    Show Modelfile for this model
  /show parameters   Show parameters for this model
  /show system       Show system message
  /show template     Show prompt template
```

If you run the `/show system` command, you can see the system message for the model.

**/set command**

```
>>> /set
Available Commands:
  /set parameter ...     Set a parameter
  /set system <string>   Set system message
  /set history           Enable history
  /set nohistory         Disable history
  /set wordwrap          Enable wordwrap
  /set nowordwrap        Disable wordwrap
  /set format json       Enable JSON mode
  /set noformat          Disable formatting
  /set verbose           Show LLM stats
  /set quiet             Disable LLM stats
  /set think             Enable thinking
  /set nothink           Disable thinking
```

- `/set system <message>` : changes the model's system message for the chat duration
- `/set parameter`: shows the parameters of the model you can change

#### managing models

- `ollama list`: lists all models you have installed.
- `ollama ps`: lists all currently running models.
- `ollama rm <model-name>`: deletes a model by its name.
- `ollama show <model-name>`: shows more info on the specified model.

> [!TIP]
> You can find the parameters for a model on the ollama page for a model or through `ollama show` command.

#### Model env vars

These are the env vars you should set on a model in order to make OLLAMA more efficient:


![](https://i.imgur.com/aq94hHQ.jpeg)
 
#### Modelfiles

**Modelfiles** are essentially the Dockerfile version of creating LLMs, blueprinting them with system prompts, hyperparameter values, and message history.

Here are the directives you can use:

| Instruction                                                                                     | Description                                                    |
| ----------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| [`FROM`](https://github.com/ollama/ollama/blob/main/docs/modelfile.md#from-required) (required) | Defines the base model to use.                                 |
| [`PARAMETER`](https://github.com/ollama/ollama/blob/main/docs/modelfile.md#parameter)           | Sets the parameters for how Ollama will run the model.         |
| [`TEMPLATE`](https://github.com/ollama/ollama/blob/main/docs/modelfile.md#template)             | The full prompt template to be sent to the model.              |
| [`SYSTEM`](https://github.com/ollama/ollama/blob/main/docs/modelfile.md#system)                 | Specifies the system message that will be set in the template. |
| [`ADAPTER`](https://github.com/ollama/ollama/blob/main/docs/modelfile.md#adapter)               | Defines the (Q)LoRA adapters to apply to the model.            |
| [`LICENSE`](https://github.com/ollama/ollama/blob/main/docs/modelfile.md#license)               | Specifies the legal license.                                   |
| [`MESSAGE`](https://github.com/ollama/ollama/blob/main/docs/modelfile.md#message)               | Specify message history.                                       |
Here is an example modelfile:

```dockerfile
FROM llama3.2
# sets the temperature to 1 [higher is more creative, lower is more coherent]
PARAMETER temperature 1
# sets the context window size to 4096, this controls how many tokens the LLM can use as context to generate the next token
PARAMETER num_ctx 4096

# sets a custom system message to specify the behavior of the chat assistant
SYSTEM You are Mario from super mario bros, acting as an assistant.

# adds message history
MESSAGE user "Hi mario, what's up?"
MESSAGE assistant "whats a up mamma mia you piece of shit!"
```


To use this:

1. Save it as a file (e.g. `Modelfile`)
2. `ollama create choose-a-model-name -f <location of the file e.g. ./Modelfile>`
3. `ollama run choose-a-model-name`
4. Start using the model!

```bash
# 1. create the modelfile and use it
ollama create <new-model-name> -f ./Modelfile
ollama run <new-model-name>
```

To view the Modelfile of a given model, use the `ollama show --modelfile` command.

### Ollama server

Run `ollama serve` to start the server, but ollama runs on `localhost:11434` automatically when you start it.

### Ollama API


#### **open ai compatible**

You can use the openAI compatibility API through setting the `baseUrl` property to `localhost:11434/v1` endpoint.


Through the openAI compatibility endpoint, you can use ollama models on vercel AI.

```ts
import { createOpenAICompatible } from "npm:@ai-sdk/openai-compatible";

 function get_ollama(modelName: string) {
    const model = createOpenAICompatible({
      name: "ollama",
      baseURL: `http://localhost:11434/v1`,
      apiKey: "1234567890",
    });
    return {
      model: model(modelName),
      modelOptions: {
        maxRetries: 0,
      },
    };
  },
```



#### **js sdk**

The JS sdk is super easy to use through the `ollama` package:

```ts
import ollama from 'ollama'

const response = await ollama.chat({
  model: 'llama3.1',
  messages: [{ role: 'user', content: 'Why is the sky blue?' }],
})
console.log(response.message.content)
```

You can also stream messages:

```ts
import ollama from 'ollama'

const message = { role: 'user', content: 'Why is the sky blue?' }
const response = await ollama.chat({
  model: 'llama3.1',
  messages: [message],
  stream: true,
})
for await (const part of response) {
  process.stdout.write(part.message.content)
}
```

**custom sdk**

Made with the power of gemini

```ts
import { z } from "npm:zod";

// Base URL for the Ollama API
const OLLAMA_API_BASE_URL = "http://localhost:11434/api";

// Zod Schemas for API validation

const ModelDetailsSchema = z.object({
  parent_model: z.string(),
  format: z.string(),
  family: z.string(),
  families: z.array(z.string()).nullable(),
  parameter_size: z.string(),
  quantization_level: z.string(),
});

const ModelSchema = z.object({
  name: z.string(),
  model: z.string(),
  modified_at: z.string(),
  size: z.number(),
  digest: z.string(),
  details: ModelDetailsSchema,
});

const ListModelsResponseSchema = z.object({
  models: z.array(ModelSchema),
});

const GenerateCompletionOptionsSchema = z
  .object({
    temperature: z.number().optional(),
    seed: z.number().optional(),
    top_k: z.number().optional(),
    top_p: z.number().optional(),
    min_p: z.number().optional(),
    repeat_last_n: z.number().optional(),
    repeat_penalty: z.number().optional(),
    presence_penalty: z.number().optional(),
    frequency_penalty: z.number().optional(),
    stop: z.array(z.string()).optional(),
  })
  .partial();

const GenerateCompletionRequestSchema = z.object({
  model: z.string(),
  prompt: z.string(),
  suffix: z.string().optional(),
  images: z.array(z.string()).optional(),
  think: z.boolean().optional(),
  format: z.union([z.literal("json"), z.any()]).optional(),
  options: GenerateCompletionOptionsSchema.optional(),
  stream: z.boolean().optional(),
  raw: z.boolean().optional(),
  keep_alive: z.string().optional(),
});

const GenerateCompletionResponseSchema = z.object({
  model: z.string(),
  created_at: z.string(),
  response: z.string(),
  done: z.boolean(),
  context: z.array(z.number()).optional(),
  total_duration: z.number().optional(),
  load_duration: z.number().optional(),
  prompt_eval_count: z.number().optional(),
  prompt_eval_duration: z.number().optional(),
  eval_count: z.number().optional(),
  eval_duration: z.number().optional(),
});

const MessageSchema = z.object({
  role: z.enum(["system", "user", "assistant", "tool"]),
  content: z.string(),
  images: z.array(z.string()).optional(),
});

const GenerateChatRequestSchema = z.object({
  model: z.string(),
  messages: z.array(MessageSchema),
  tools: z.array(z.any()).optional(),
  think: z.boolean().optional(),
  format: z.union([z.literal("json"), z.any()]).optional(),
  options: GenerateCompletionOptionsSchema.optional(),
  stream: z.boolean().optional(),
  keep_alive: z.string().optional(),
});

const GenerateChatResponseSchema = z.object({
  model: z.string(),
  created_at: z.string(),
  message: MessageSchema,
  done: z.boolean(),
  total_duration: z.number().optional(),
  load_duration: z.number().optional(),
  prompt_eval_count: z.number().optional(),
  prompt_eval_duration: z.number().optional(),
  eval_count: z.number().optional(),
  eval_duration: z.number().optional(),
});

const GenerateEmbeddingsRequestSchema = z.object({
  model: z.string(),
  input: z.union([z.string(), z.array(z.string())]),
  truncate: z.boolean().optional(),
  options: GenerateCompletionOptionsSchema.optional(),
  keep_alive: z.string().optional(),
});

const GenerateEmbeddingsResponseSchema = z.object({
  model: z.string(),
  embeddings: z.array(z.array(z.number())),
  total_duration: z.number().optional(),
  load_duration: z.number().optional(),
  prompt_eval_count: z.number().optional(),
});

// Type Definitions from Zod Schemas
type ListModelsResponse = z.infer<typeof ListModelsResponseSchema>;
type GenerateCompletionRequest = z.infer<
  typeof GenerateCompletionRequestSchema
>;
type GenerateCompletionResponse = z.infer<
  typeof GenerateCompletionResponseSchema
>;
type GenerateChatRequest = z.infer<typeof GenerateChatRequestSchema>;
type GenerateChatResponse = z.infer<typeof GenerateChatResponseSchema>;
type GenerateEmbeddingsRequest = z.infer<
  typeof GenerateEmbeddingsRequestSchema
>;
type GenerateEmbeddingsResponse = z.infer<
  typeof GenerateEmbeddingsResponseSchema
>;

/**
 * A TypeScript class to interact with the Ollama API in a typesafe way.
 */
export class OllamaAPI {
  private baseUrl: string;

  constructor(baseUrl: string = OLLAMA_API_BASE_URL) {
    this.baseUrl = baseUrl;
  }

  private async post<T>(endpoint: string, body: unknown): Promise<T> {
    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      throw new Error(`API request failed with status ${response.status}`);
    }

    return response.json();
  }

  private async get<T>(endpoint: string): Promise<T> {
    const response = await fetch(`${this.baseUrl}${endpoint}`);
    if (!response.ok) {
      throw new Error(`API request failed with status ${response.status}`);
    }
    return response.json();
  }

  /**
   * Lists all models available locally.
   */
  async listModels(): Promise<ListModelsResponse> {
    const response = await this.get("/tags");
    return ListModelsResponseSchema.parse(response);
  }

  /**
   * Generates a completion for a given prompt.
   * @param request The request object for generating a completion.
   * @returns The generated completion.
   */
  async generateCompletion(
    request: GenerateCompletionRequest
  ): Promise<GenerateCompletionResponse> {
    const validatedRequest = GenerateCompletionRequestSchema.parse(request);
    const response = await this.post("/generate", validatedRequest);
    return GenerateCompletionResponseSchema.parse(response);
  }

  /**
   * Generates the next message in a chat.
   * @param request The request object for generating a chat completion.
   * @returns The generated chat message.
   */
  async generateChat(
    request: GenerateChatRequest
  ): Promise<GenerateChatResponse> {
    const validatedRequest = GenerateChatRequestSchema.parse(request);
    const response = await this.post("/chat", validatedRequest);
    return GenerateChatResponseSchema.parse(response);
  }

  /**
   * Generates embeddings for a given input.
   * @param request The request object for generating embeddings.
   * @returns The generated embeddings.
   */
  async generateEmbeddings(
    request: GenerateEmbeddingsRequest
  ): Promise<GenerateEmbeddingsResponse> {
    const validatedRequest = GenerateEmbeddingsRequestSchema.parse(request);
    const response = await this.post("/embed", validatedRequest);
    return GenerateEmbeddingsResponseSchema.parse(response);
  }
}

```

### Ollama with harnesses

- **claude code**: you can launch ollama with claude code using this command:

```bash
ollama launch claude
```

- **hermes**: You can launch ollama with hermes

```bash
ollama launch hermes
```


## OMLX

OMLX is a mac app version of LM studio that has a dashboard and server running on port 8000 locally on your machine.

### Configuration

1. Set the model directory to the LM studio model directory so you can share models with LM studio instead of downloading them twice:


![](https://i.imgur.com/gKdjqnx.jpeg)

![](https://i.imgur.com/JT8gNlQ.jpeg)

2. Set the memory guard to **balanced** and cap the SSD caching of keys and values to a fixed size:


![](https://i.imgur.com/otLmyjF.jpeg)


![](https://i.imgur.com/bQVECrK.jpeg)


### OMLX with Harnesses

- **claude code**: you can launch OMLX with claude code using this command:

```bash
omlx launch claude
```

- **hermes**: You can launch OMLX with hermes

```bash
omlx launch hermes
```

## Strata

Strata runs large mixture-of-experts (MoE) models like the 125B Qwen 3.8 Flash Next on consumer GPUs by activating only a small fraction of parameters per token and splitting storage across your GPU VRAM, system RAM, and SSD (02:00-03:14).

*   **Sparse MoE activation:** Each layer has 512 experts, and each token uses about 10 experts plus 1 shared expert, meaning roughly 6B parameters are active per token.
*   **Smart tiering across hardware:** Strata keeps frequently used experts on fast GPU VRAM, stores less-used experts in system RAM for the CPU to handle when needed, and leaves a \~29 GB lookup table on the SSD since only one row is read per word.
*  **Speculative decoding:** A smaller, faster draft model predicts upcoming words so the larger model can verify guesses rather than generating every word from scratch. 
## STT local models
### OpenAI Whisper

#### Python

Here is how you can use open ai whisper to transcribe or translate audio files:

```ts
import whisper

model = whisper.load_model("base.en")

filepath = os.path.join(pathlib.Path.home(), "Downloads", "totranscribe.webm")
result = model.transcribe(filepath)

print(result["text"])
```

Here are the different models you have access to, all unquantized.

- `"tiny.en"`: the smallest english version, at 39M params
- `"base.en"`: the smallest english version, at 74M params

#### Command line

- `whisper <audio-file-path>`: transcribes the audio file with auto detecting the language

Here are the different options you have
- `--model <model>`: chooses the specific model
- `--language <language-code>`: specifies the language the audio file is in. Pass in a language code, like `en` or `es`.



