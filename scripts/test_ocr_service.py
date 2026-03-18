import os
import sys
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import requests
import json

def test_ocr_service(image_path: str):
    url = "http://localhost:8001/api/v1/ocr/extract"
    
    if not os.path.exists(image_path):
        print(f"错误：图片文件不存在 - {image_path}")
        return
    
    print("=" * 60)
    print("测试OCR服务 - 配料表识别和数据库查询")
    print("=" * 60)
    print(f"\n图片路径: {image_path}")
    print(f"服务地址: {url}")
    print("\n" + "-" * 60)
    
    try:
        with open(image_path, 'rb') as f:
            files = {'file': (os.path.basename(image_path), f, 'image/jpeg')}
            response = requests.post(url, files=files, timeout=60)
        
        if response.status_code == 200:
            result = response.json()
            
            print("\n✓ OCR识别成功！\n")
            print("-" * 60)
            
            print(f"图片ID: {result.get('image_id', 'N/A')}")
            print(f"\nOCR识别文本:")
            print(result.get('ocr_text', 'N/A'))
            
            print("\n" + "-" * 60)
            print("识别的配料成分:")
            print("-" * 60)
            
            ingredients = result.get('ingredients', [])
            if ingredients:
                for i, ingredient in enumerate(ingredients, 1):
                    print(f"  {i}. {ingredient}")
            else:
                print("  未检测到配料表")
            
            print("\n" + "-" * 60)
            print("添加剂信息:")
            print("-" * 60)
            
            additives = result.get('additives', [])
            if additives:
                for i, additive in enumerate(additives, 1):
                    status_icon = "✓" if additive['in_database'] else "○"
                    print(f"  {i}. {status_icon} {additive['name']}")
                    
                    if additive['in_database']:
                        print(f"      分类: {additive.get('category', 'N/A')}")
                        print(f"      风险等级: {additive.get('risk_level', 'N/A')}")
                        print(f"      ADI值: {additive.get('adi_value', 'N/A')} mg/kg bw/day")
                        if additive.get('description'):
                            print(f"      描述: {additive['description'][:80]}...")
                    else:
                        print(f"      状态: 数据库中无此成分信息")
                    print()
            else:
                print("  未检测到已知添加剂")
            
            print("\n" + "=" * 60)
            print("统计信息:")
            print("-" * 60)
            print(f"  识别的配料总数: {len(ingredients)}")
            print(f"  匹配的添加剂数: {sum(1 for a in additives if a['in_database'])}")
            print(f"  未匹配的成分数: {sum(1 for a in additives if not a['in_database'])}")
            
            high_risk = [a for a in additives if a.get('risk_level') == 'high']
            medium_risk = [a for a in additives if a.get('risk_level') == 'medium']
            
            if high_risk:
                print(f"\n  ⚠️  高风险添加剂 ({len(high_risk)}个):")
                for a in high_risk:
                    print(f"      - {a['name']}")
            
            if medium_risk:
                print(f"\n  ⚡ 中风险添加剂 ({len(medium_risk)}个):")
                for a in medium_risk:
                    print(f"      - {a['name']}")
            
            print("\n" + "=" * 60)
            
        else:
            print(f"\n✗ 请求失败，状态码: {response.status_code}")
            print(f"错误信息: {response.text}")
            
    except requests.exceptions.Timeout:
        print("\n✗ 请求超时，请检查OCR服务是否正常运行")
    except requests.exceptions.ConnectionError:
        print("\n✗ 连接失败，请检查OCR服务是否启动")
        print("   启动命令: python backend/services/ocr-service/main.py")
    except Exception as e:
        print(f"\n✗ 发生错误: {str(e)}")

if __name__ == "__main__":
    image_path = "c:\\LLM\\langchain\\foodscanner\\test2.jpg"
    
    test_ocr_service(image_path)
