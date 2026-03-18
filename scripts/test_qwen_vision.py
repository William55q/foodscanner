import os
import sys
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import base64
from dashscope import MultiModalConversation
from backend.shared.qwen_config import qwen_settings

def encode_image_to_base64(image_path: str) -> str:
    with open(image_path, 'rb') as image_file:
        encoded_string = base64.b64encode(image_file.read()).decode('utf-8')
    return encoded_string

def analyze_image_with_qwen(image_path: str, question: str = "这张图片中包含什么内容？请详细描述图片中的所有元素。") -> dict:
    try:
        image_base64 = encode_image_to_base64(image_path)
        
        messages = [{
            "role": "user",
            "content": [
                {
                    "image": f"data:image/jpeg;base64,{image_base64}"
                },
                {
                    "text": question
                }
            ]
        }]
        
        response = MultiModalConversation.call(
            api_key=qwen_settings.DASHSCOPE_API_KEY,
            model=qwen_settings.QWEN_MODEL,
            messages=messages,
            vl_high_resolution_images=True
        )
        
        return {
            "success": True,
            "content": response.output.choices[0].message.content[0]["text"],
            "input_tokens": response.usage.input_tokens,
            "output_tokens": response.usage.output_tokens,
            "total_tokens": response.usage.total_tokens
        }
        
    except Exception as e:
        return {
            "success": False,
            "error": str(e),
            "content": None
        }

def extract_ingredients_from_image(image_path: str) -> dict:
    question = """
    请仔细观察这张图片，识别并提取其中的配料表信息。
    
    要求：
    1. 如果图片中包含配料表，请列出所有配料成分
    2. 按照配料在配料表中的顺序列出（含量从高到低）
    3. 识别配料表中可能包含的食品添加剂，并标注出来
    4. 如果图片中没有配料表，请说明图片中显示的是什么内容
    
    请以JSON格式返回结果，格式如下：
    {
        "has_ingredients": true/false,
        "ingredients": ["配料1", "配料2", ...],
        "additives": ["添加剂1", "添加剂2", ...],
        "description": "图片内容描述"
    }
    """
    
    return analyze_image_with_qwen(image_path, question)

if __name__ == "__main__":
    image_path = "c:\\LLM\\langchain\\foodscanner\\test.png"
    
    print("=" * 50)
    print("Qwen3.5 图片识别测试")
    print("=" * 50)
    print(f"\n图片路径: {image_path}")
    print(f"使用模型: {qwen_settings.QWEN_MODEL}")
    print(f"API Key: {qwen_settings.DASHSCOPE_API_KEY[:20]}...")
    print("\n" + "=" * 50)
    
    print("\n测试1: 基本图片内容识别")
    print("-" * 50)
    result = analyze_image_with_qwen(image_path, "这张图片中包含什么内容？请详细描述。")
    
    if result["success"]:
        print(f"✓ 识别成功")
        print(f"\n识别结果:\n{result['content']}")
        print(f"\nToken使用:")
        print(f"  - 输入Token: {result['input_tokens']}")
        print(f"  - 输出Token: {result['output_tokens']}")
        print(f"  - 总计Token: {result['total_tokens']}")
    else:
        print(f"✗ 识别失败: {result['error']}")
    
    print("\n" + "=" * 50)
    print("\n测试2: 配料表提取")
    print("-" * 50)
    result = extract_ingredients_from_image(image_path)
    
    if result["success"]:
        print(f"✓ 识别成功")
        print(f"\n识别结果:\n{result['content']}")
    else:
        print(f"✗ 识别失败: {result['error']}")
    
    print("\n" + "=" * 50)
