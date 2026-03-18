要使用 API 在 Qwen3.5 模型（如 `qwen3.5-plus`）中发起带图片的多模态对话，需调用阿里云百炼平台的多模态对话接口，并设置 `vl_high_resolution_images=true`。以下是具体方法：

### Python 示例

```python
import os
from dashscope import MultiModalConversation

messages = [{
    "role": "user",
    "content": [
        {"image": "https://help-static-aliyun-doc.aliyuncs.com/file-manage-files/zh-CN/20250212/earbrt/vcg_VCG211286867973_RF.jpg"},
        {"text": "What festival atmosphere does this picture show?"}
    ]
}]

response = MultiModalConversation.call(
    api_key=os.getenv('DASHSCOPE_API_KEY'),
    model='qwen3.5-plus',
    messages=messages,
    vl_high_resolution_images=True
)

print("Model output:", response.output.choices[0].message.content[0]["text"])
print("Total input tokens:", response.usage.input_tokens)
```

### Java 示例

```java
Map<String, Object> map = new HashMap<>();
// 注意：当 vlHighResolutionImages=true 时，max_pixels 参数无效
MultiModalMessage userMessage = MultiModalMessage.builder()
    .role(Role.USER.getValue())
    .content(Arrays.asList(
        map,
        Collections.singletonMap("text", "What festival atmosphere does this picture show?")
    ))
    .build();

MultiModalConversationParam param = MultiModalConversationParam.builder()
    .apiKey(System.getenv("DASHSCOPE_API_KEY"))
    .model("qwen3.5-plus")
    .message(userMessage)
    .vlHighResolutionImages(true)
    .build();

MultiModalConversationResult result = conv.call(param);
System.out.println(result.getOutput().getChoices().get(0).getMessage().getContent().get(0).get("text"));
System.out.println(result.getUsage().getInputTokens());
```

### curl 示例（北京地域）

```bash
curl -X POST https://dashscope.aliyuncs.com/api/v1/services/aigc/multimodal-generation/generation \
-H "Authorization: Bearer $DASHSCOPE_API_KEY" \
-H 'Content-Type: application/json' \
-d '{
  "model": "qwen3.5-plus",
  "input": {
    "messages": [{
      "role": "user",
      "content": [
        {"image": "https://help-static-aliyun-doc.aliyuncs.com/.../vcg_VCG211286867973_RF.jpg"},
        {"text": "What festival atmosphere does this picture show?"}
      ]
    }]
  },
  "parameters": {
    "vl_high_resolution_images": true
  }
}'
```

> **注意**：
>
> - 图片需通过 URL 提供；
> - 若使用非北京地域模型，请替换对应 endpoint（如新加坡为 `dashscope-intl.aliyuncs.com`）；
> - 必须使用具备视觉能力的模型（如 `qwen3.5-plus`）。

相关链接
Chatbox 如何在 Chatbox 中使用大模型 API\_大模型服务平台百炼(Model Studio) | 大模型服务平台百炼 <https://help.aliyun.com/zh/model-studio/chatbox>
Dify Dify接入百炼模型构建大模型应用-大模型服务平台百炼-阿里云\_大模型服务平台百炼(Model Studio) | 大模型服务平台百炼 <https://help.aliyun.com/zh/model-studio/dify>
Image and video understanding | 大模型服务平台百炼 <https://help.aliyun.com/zh/model-studio/vision>
深入研究（Qwen-Deep-Research） | 大模型服务平台百炼 <https://help.aliyun.com/zh/model-studio/qwen-deep-research>
