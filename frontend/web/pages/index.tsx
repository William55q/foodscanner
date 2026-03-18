import { useState, useCallback } from 'react';
import Head from 'next/head';
import axios from 'axios';

interface IngredientInfo {
  name: string;
  in_database: boolean;
  category?: string;
  risk_level?: string;
  description?: string;
  adi_value?: number;
  function?: string;
  risk_description?: string;
}

interface AnalysisResult {
  success: boolean;
  image_id: string;
  ocr_text: string;
  ingredients: string[];
  additives: IngredientInfo[];
}

export default function Home() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [results, setResults] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
      setResults(null);
      setError(null);
    }
  };

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      if (file.type.startsWith('image/')) {
        setSelectedFile(file);
        setPreviewUrl(URL.createObjectURL(file));
        setResults(null);
        setError(null);
      }
    }
  }, []);

  const handleSubmit = async () => {
    if (!selectedFile) return;

    setIsLoading(true);
    setError(null);

    const formData = new FormData();
    formData.append('file', selectedFile);

    try {
      const response = await axios.post<AnalysisResult>(
        'http://localhost:8001/api/v1/ocr/extract',
        formData,
        {
          headers: { 'Content-Type': 'multipart/form-data' },
          timeout: 60000,
        }
      );
      setResults(response.data);
    } catch (err: any) {
      if (err.code === 'ECONNREFUSED') {
        setError('无法连接到OCR服务，请确保后端服务已启动');
      } else {
        setError(err.response?.data?.detail || err.message || '分析失败');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const getRiskColor = (level?: string) => {
    switch (level) {
      case 'high': return '#dc2626';
      case 'medium': return '#f59e0b';
      case 'low': return '#10b981';
      case 'safe': return '#3b82f6';
      default: return '#6b7280';
    }
  };

  const getRiskLabel = (level?: string) => {
    switch (level) {
      case 'high': return '⚠️ 高风险';
      case 'medium': return '⚡ 中风险';
      case 'low': return '🟡 低风险';
      case 'safe': return '🟢 安全';
      default: return '⚪ 未知';
    }
  };

  const getCategoryLabel = (category?: string) => {
    const map: Record<string, string> = {
      preservative: '防腐剂',
      antioxidant: '抗氧化剂',
      colorant: '色素',
      flavor_enhancer: '增味剂',
      sweetener: '甜味剂',
      acidity_regulator: '酸度调节剂',
      thickener: '增稠剂',
      emulsifier: '乳化剂',
      stabilizer: '稳定剂',
      flavoring: '香料/调味',
      expanding_agent: '膨松剂',
      salt: '盐',
    };
    return category ? map[category] || category : '未知';
  };

  const matchedAdditives = results?.additives.filter((a) => a.in_database) || [];
  const unmatchedAdditives = results?.additives.filter((a) => !a.in_database) || [];
  const highRisk = matchedAdditives.filter((a) => a.risk_level === 'high');
  const mediumRisk = matchedAdditives.filter((a) => a.risk_level === 'medium');

  return (
    <div className="container">
      <Head>
        <title>FoodScan 健康配料分析助手</title>
        <meta name="description" content="扫描食品配料表，分析健康风险" />
      </Head>

      <header className="header">
        <h1>🍽️ FoodScan 健康配料分析</h1>
        <p>上传食品包装图片，智能识别配料表并分析健康风险</p>
      </header>

      <main className="main">
        <div
          className={`upload-area ${isDragging ? 'dragging' : ''} ${selectedFile ? 'has-file' : ''}`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          {!selectedFile ? (
            <>
              <div className="upload-icon">📷</div>
              <p className="upload-text">拖拽图片到这里，或点击选择文件</p>
              <p className="upload-hint">支持 JPG、PNG 格式</p>
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="file-input"
              />
            </>
          ) : (
            <div className="preview-container">
              <img src={previewUrl!} alt="预览" className="preview-image" />
              <button
                className="remove-btn"
                onClick={() => {
                  setSelectedFile(null);
                  setPreviewUrl(null);
                  setResults(null);
                }}
              >
                ✕
              </button>
            </div>
          )}
        </div>

        {selectedFile && (
          <button
            className={`submit-btn ${isLoading ? 'loading' : ''}`}
            onClick={handleSubmit}
            disabled={isLoading}
          >
            {isLoading ? '分析中...' : '🔍 开始分析'}
          </button>
        )}

        {error && (
          <div className="error-box">
            <span className="error-icon">❌</span>
            <span>{error}</span>
          </div>
        )}

        {results && (
          <div className="results-section">
            <div className="results-header">
              <h2>📊 分析结果</h2>
              <span className="result-count">
                识别到 {results.additives.length} 种配料
              </span>
            </div>

            {(highRisk.length > 0 || mediumRisk.length > 0) && (
              <div className="risk-warning">
                {highRisk.length > 0 && (
                  <div className="risk-alert high">
                    <span className="risk-title">⚠️ 高风险成分 ({highRisk.length})</span>
                    <div className="risk-items">
                      {highRisk.map((item, idx) => (
                        <span key={idx} className="risk-item">{item.name}</span>
                      ))}
                    </div>
                  </div>
                )}
                {mediumRisk.length > 0 && (
                  <div className="risk-alert medium">
                    <span className="risk-title">⚡ 中风险成分 ({mediumRisk.length})</span>
                    <div className="risk-items">
                      {mediumRisk.map((item, idx) => (
                        <span key={idx} className="risk-item">{item.name}</span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {matchedAdditives.length > 0 && (
              <div className="additives-list">
                <h3>✅ 数据库匹配</h3>
                <div className="additives-grid">
                  {matchedAdditives.map((item, idx) => (
                    <div
                      key={idx}
                      className="additive-card"
                      style={{ borderLeftColor: getRiskColor(item.risk_level) }}
                    >
                      <div className="card-header">
                        <span className="additive-name">{item.name}</span>
                        <span
                          className="risk-badge"
                          style={{ backgroundColor: getRiskColor(item.risk_level) }}
                        >
                          {getRiskLabel(item.risk_level)}
                        </span>
                      </div>
                      <div className="card-body">
                        <p className="additive-function">
                          <strong>功能：</strong>{item.function || '未知'}
                        </p>
                        <p className="additive-category">
                          <strong>分类：</strong>{getCategoryLabel(item.category)}
                        </p>
                        {item.adi_value && (
                          <p className="additive-adi">
                            <strong>ADI值：</strong>{item.adi_value} mg/kg bw/day
                          </p>
                        )}
                        {item.description && (
                          <p className="additive-desc">{item.description}</p>
                        )}
                        {item.risk_description && (
                          <p className="additive-risk">
                            <strong>风险说明：</strong>{item.risk_description}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {unmatchedAdditives.length > 0 && (
              <div className="additives-list unmatched">
                <h3>⚪ 未匹配成分</h3>
                <div className="unmatched-tags">
                  {unmatchedAdditives.map((item, idx) => (
                    <span key={idx} className="unmatched-tag">{item.name}</span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      <style jsx global>{`
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }
        body {
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          min-height: 100vh;
        }
        .container {
          max-width: 900px;
          margin: 0 auto;
          padding: 20px;
        }
        .header {
          text-align: center;
          padding: 30px 0;
          color: white;
        }
        .header h1 {
          font-size: 2.5rem;
          margin-bottom: 10px;
          text-shadow: 2px 2px 4px rgba(0,0,0,0.2);
        }
        .header p {
          font-size: 1.1rem;
          opacity: 0.9;
        }
        .main {
          background: white;
          border-radius: 20px;
          padding: 30px;
          box-shadow: 0 20px 60px rgba(0,0,0,0.3);
        }
        .upload-area {
          border: 3px dashed #e0e0e0;
          border-radius: 16px;
          padding: 60px 30px;
          text-align: center;
          cursor: pointer;
          transition: all 0.3s ease;
          position: relative;
          background: #f9fafb;
        }
        .upload-area.dragging {
          border-color: #667eea;
          background: #f0f4ff;
        }
        .upload-area.has-file {
          padding: 20px;
        }
        .upload-icon {
          font-size: 4rem;
          margin-bottom: 15px;
        }
        .upload-text {
          font-size: 1.2rem;
          color: #374151;
          margin-bottom: 8px;
        }
        .upload-hint {
          font-size: 0.9rem;
          color: #9ca3af;
        }
        .file-input {
          position: absolute;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          opacity: 0;
          cursor: pointer;
        }
        .preview-container {
          position: relative;
          display: inline-block;
        }
        .preview-image {
          max-width: 100%;
          max-height: 300px;
          border-radius: 12px;
          object-fit: contain;
        }
        .remove-btn {
          position: absolute;
          top: -10px;
          right: -10px;
          width: 30px;
          height: 30px;
          border-radius: 50%;
          background: #ef4444;
          color: white;
          border: none;
          cursor: pointer;
          font-size: 1.2rem;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .submit-btn {
          width: 100%;
          padding: 16px;
          margin-top: 20px;
          font-size: 1.1rem;
          font-weight: 600;
          color: white;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          border: none;
          border-radius: 12px;
          cursor: pointer;
          transition: all 0.3s ease;
        }
        .submit-btn:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 10px 30px rgba(102, 126, 234, 0.4);
        }
        .submit-btn.loading {
          opacity: 0.7;
          cursor: not-allowed;
        }
        .error-box {
          margin-top: 20px;
          padding: 15px;
          background: #fee;
          border: 1px solid #fcc;
          border-radius: 10px;
          color: #c00;
          display: flex;
          align-items: center;
          gap: 10px;
        }
        .results-section {
          margin-top: 30px;
          animation: fadeIn 0.5s ease;
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .results-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 20px;
          padding-bottom: 15px;
          border-bottom: 2px solid #e5e7eb;
        }
        .results-header h2 {
          font-size: 1.5rem;
          color: #1f2937;
        }
        .result-count {
          background: #e0e7ff;
          color: #4338ca;
          padding: 6px 14px;
          border-radius: 20px;
          font-size: 0.9rem;
          font-weight: 500;
        }
        .risk-warning {
          margin-bottom: 25px;
        }
        .risk-alert {
          padding: 15px 20px;
          border-radius: 12px;
          margin-bottom: 10px;
        }
        .risk-alert.high {
          background: #fef2f2;
          border: 1px solid #fecaca;
        }
        .risk-alert.medium {
          background: #fffbeb;
          border: 1px solid #fde68a;
        }
        .risk-title {
          font-weight: 600;
          font-size: 1rem;
          display: block;
          margin-bottom: 8px;
        }
        .risk-items {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }
        .risk-item {
          background: white;
          padding: 4px 12px;
          border-radius: 15px;
          font-size: 0.9rem;
        }
        .additives-list h3 {
          font-size: 1.2rem;
          color: #374151;
          margin-bottom: 15px;
        }
        .additives-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
          gap: 15px;
        }
        .additive-card {
          background: white;
          border-radius: 12px;
          border-left: 4px solid;
          box-shadow: 0 2px 8px rgba(0,0,0,0.08);
          overflow: hidden;
          transition: transform 0.2s ease;
        }
        .additive-card:hover {
          transform: translateY(-2px);
          box-shadow: 0 4px 12px rgba(0,0,0,0.12);
        }
        .card-header {
          padding: 15px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          border-bottom: 1px solid #f3f4f6;
        }
        .additive-name {
          font-weight: 600;
          font-size: 1.1rem;
          color: #111827;
        }
        .risk-badge {
          padding: 4px 10px;
          border-radius: 15px;
          font-size: 0.75rem;
          color: white;
          font-weight: 500;
        }
        .card-body {
          padding: 15px;
        }
        .card-body p {
          margin-bottom: 8px;
          font-size: 0.9rem;
          color: #4b5563;
          line-height: 1.5;
        }
        .card-body p:last-child {
          margin-bottom: 0;
        }
        .unmatched {
          margin-top: 25px;
        }
        .unmatched-tags {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
        }
        .unmatched-tag {
          background: #f3f4f6;
          color: #6b7280;
          padding: 8px 16px;
          border-radius: 20px;
          font-size: 0.9rem;
        }
      `}</style>
    </div>
  );
}
