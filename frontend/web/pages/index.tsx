import { useState, useCallback, useRef, useEffect } from 'react';
import Head from 'next/head';
import axios from 'axios';

interface IngredientInfo {
  name: string;
  ingredient_type: string;
  in_database: boolean;
  category?: string;
  risk_level?: string;
  description?: string;
  adi_value?: number;
  function?: string;
  risk_description?: string;
  image_url?: string;
  calories?: number;
  protein?: number;
  fat?: number;
  carbohydrates?: number;
  sugar?: number;
  health_benefits?: string;
  edible_value?: string;
}

interface AnalysisResult {
  success: boolean;
  image_id: string;
  ocr_text: string;
  ingredients: string[];
  additives: IngredientInfo[];
  unrecognized: string[];
}

interface SearchSuggestion {
  name: string;
  ingredient_type: string;
  category?: string;
  risk_level?: string;
}

interface SearchResult extends IngredientInfo {
  relevance_score: number;
}

export default function Home() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [results, setResults] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  
  const [searchQuery, setSearchQuery] = useState('');
  const [searchSuggestions, setSearchSuggestions] = useState<SearchSuggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [searchResults, setSearchResults] = useState<SearchResult[] | null>(null);
  const [highlightedCard, setHighlightedCard] = useState<string | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const suggestionsRef = useRef<HTMLDivElement>(null);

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

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (suggestionsRef.current && !suggestionsRef.current.contains(event.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearchInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchQuery(value);
    
    if (value.trim()) {
      try {
        const response = await axios.get<SearchSuggestion[]>(
          `http://localhost:8001/api/v1/search/suggestions?q=${encodeURIComponent(value)}`
        );
        setSearchSuggestions(response.data);
        setShowSuggestions(true);
      } catch (err) {
        console.error('Failed to fetch suggestions:', err);
      }
    } else {
      setSearchSuggestions([]);
      setShowSuggestions(false);
    }
  };

  const handleSuggestionClick = (suggestion: SearchSuggestion) => {
    setSearchQuery(suggestion.name);
    setShowSuggestions(false);
    
    if (results) {
      const cardElement = document.getElementById(`card-${suggestion.name}`);
      if (cardElement) {
        cardElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setHighlightedCard(suggestion.name);
        setTimeout(() => setHighlightedCard(null), 2000);
      }
    } else {
      handleSearch(suggestion.name);
    }
  };

  const handleSearch = async (query?: string) => {
    const searchTerm = query || searchQuery;
    if (!searchTerm.trim()) return;
    
    setShowSuggestions(false);
    try {
      const response = await axios.get<SearchResult[]>(
        `http://localhost:8001/api/v1/search?q=${encodeURIComponent(searchTerm)}`
      );
      setSearchResults(response.data);
    } catch (err) {
      console.error('Search failed:', err);
    }
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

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
          timeout: 120000,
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

  const getCategoryLabel = (category?: string, type?: string) => {
    if (type === 'raw_material') {
      const rawMaterialMap: Record<string, string> = {
        grain: '谷物',
        vegetable: '蔬菜',
        fruit: '水果',
        meat: '肉类',
        seafood: '海鲜',
        dairy: '乳制品',
        nut: '坚果',
        bean: '豆类',
        spice: '香料',
        oil: '油脂',
        sweetener: '甜味原料',
        other: '其他原料',
      };
      return category ? rawMaterialMap[category] || category : '未知';
    }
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

  const matchedAdditives = results?.additives.filter((a) => a.in_database && a.ingredient_type === 'additive') || [];
  const matchedRawMaterials = results?.additives.filter((a) => a.in_database && a.ingredient_type === 'raw_material') || [];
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
        <div className="search-section">
          <div className="search-container" ref={suggestionsRef}>
            <input
              ref={searchInputRef}
              type="text"
              className="search-input"
              placeholder="搜索配料或添加剂..."
              value={searchQuery}
              onChange={handleSearchInputChange}
              onKeyDown={handleSearchKeyDown}
              onFocus={() => searchQuery.trim() && setShowSuggestions(true)}
            />
            <button className="search-btn" onClick={() => handleSearch()}>
              🔍 搜索
            </button>
            
            {showSuggestions && searchSuggestions.length > 0 && (
              <div className="suggestions-dropdown">
                {searchSuggestions.map((suggestion, idx) => (
                  <div
                    key={idx}
                    className="suggestion-item"
                    onClick={() => handleSuggestionClick(suggestion)}
                  >
                    <span className="suggestion-name">{suggestion.name}</span>
                    <span className={`suggestion-type ${suggestion.ingredient_type}`}>
                      {suggestion.ingredient_type === 'additive' ? '添加剂' : '原材料'}
                    </span>
                    {suggestion.risk_level && (
                      <span className={`suggestion-risk ${suggestion.risk_level}`}>
                        {getRiskLabel(suggestion.risk_level)}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {searchResults && (
          <div className="search-results-section">
            <div className="results-header">
              <h2>🔍 搜索结果</h2>
              <span className="result-count">
                找到 {searchResults.length} 条结果
              </span>
              <button 
                className="clear-search-btn"
                onClick={() => {
                  setSearchResults(null);
                  setSearchQuery('');
                }}
              >
                清除搜索
              </button>
            </div>
            
            {searchResults.length > 0 ? (
              <div className="additives-grid">
                {searchResults.map((item, idx) => (
                  <div
                    key={idx}
                    className={`card ${item.ingredient_type === 'raw_material' ? 'raw-material-card' : 'additive-card'}`}
                    style={{ borderLeftColor: item.ingredient_type === 'additive' ? getRiskColor(item.risk_level) : '#10b981' }}
                  >
                    <div className="card-header">
                      <span className="additive-name">{item.name}</span>
                      {item.ingredient_type === 'additive' ? (
                        <span
                          className="risk-badge"
                          style={{ backgroundColor: getRiskColor(item.risk_level) }}
                        >
                          {getRiskLabel(item.risk_level)}
                        </span>
                      ) : (
                        <span className="risk-badge" style={{ backgroundColor: '#10b981' }}>
                          🌿 原材料
                        </span>
                      )}
                    </div>
                    <div className="card-body">
                      <p className="additive-category">
                        <strong>分类：</strong>{getCategoryLabel(item.category, item.ingredient_type)}
                      </p>
                      {item.description && (
                        <p className="additive-desc">{item.description}</p>
                      )}
                      {item.ingredient_type === 'additive' && (
                        <>
                          {item.function && (
                            <p className="additive-function"><strong>功能：</strong>{item.function}</p>
                          )}
                          {item.adi_value && (
                            <p className="additive-adi"><strong>ADI值：</strong>{item.adi_value} mg/kg bw/day</p>
                          )}
                          {item.risk_description && (
                            <p className="additive-risk"><strong>风险说明：</strong>{item.risk_description}</p>
                          )}
                        </>
                      )}
                      {item.ingredient_type === 'raw_material' && (
                        <>
                          {(item.calories || item.protein || item.fat || item.sugar) && (
                            <div className="nutrition-info">
                              <strong>营养成分 (每100g)：</strong>
                              <div className="nutrition-grid">
                                {item.calories && <span>🔥 热量: {item.calories} kcal</span>}
                                {item.protein && <span>🥩 蛋白质: {item.protein}g</span>}
                                {item.fat && <span>🧈 脂肪: {item.fat}g</span>}
                                {item.carbohydrates && <span>🍚 碳水: {item.carbohydrates}g</span>}
                                {item.sugar && <span>🍬 糖分: {item.sugar}g</span>}
                              </div>
                            </div>
                          )}
                          {item.health_benefits && (
                            <p className="health-benefits"><strong>健康价值：</strong>{item.health_benefits}</p>
                          )}
                          {item.edible_value && (
                            <p className="edible-value"><strong>食用建议：</strong>{item.edible_value}</p>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="no-results">
                <p>未找到匹配的配料</p>
              </div>
            )}
          </div>
        )}

        <div className="divider">
          <span>或上传图片识别</span>
        </div>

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
                <h3>🧪 食品添加剂</h3>
                <div className="additives-grid">
                  {matchedAdditives.map((item, idx) => (
                    <div
                      key={idx}
                      id={`card-${item.name}`}
                      className={`additive-card ${highlightedCard === item.name ? 'highlighted' : ''}`}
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
                          <strong>分类：</strong>{getCategoryLabel(item.category, item.ingredient_type)}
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

            {matchedRawMaterials.length > 0 && (
              <div className="additives-list raw-materials">
                <h3>🌿 原材料</h3>
                <div className="additives-grid">
                  {matchedRawMaterials.map((item, idx) => (
                    <div
                      key={idx}
                      id={`card-${item.name}`}
                      className={`raw-material-card ${highlightedCard === item.name ? 'highlighted' : ''}`}
                    >
                      <div className="card-header">
                        <span className="additive-name">{item.name}</span>
                        {item.image_url && (
                          <img src={item.image_url} alt={item.name} className="material-icon" />
                        )}
                      </div>
                      <div className="card-body">
                        <p className="additive-category">
                          <strong>分类：</strong>{getCategoryLabel(item.category, item.ingredient_type)}
                        </p>
                        {item.description && (
                          <p className="additive-desc">{item.description}</p>
                        )}
                        {(item.calories || item.protein || item.fat || item.sugar) && (
                          <div className="nutrition-info">
                            <strong>营养成分 (每100g)：</strong>
                            <div className="nutrition-grid">
                              {item.calories && <span>🔥 热量: {item.calories} kcal</span>}
                              {item.protein && <span>🥩 蛋白质: {item.protein}g</span>}
                              {item.fat && <span>🧈 脂肪: {item.fat}g</span>}
                              {item.carbohydrates && <span>🍚 碳水: {item.carbohydrates}g</span>}
                              {item.sugar && <span>🍬 糖分: {item.sugar}g</span>}
                            </div>
                          </div>
                        )}
                        {item.health_benefits && (
                          <p className="health-benefits">
                            <strong>健康价值：</strong>{item.health_benefits}
                          </p>
                        )}
                        {item.edible_value && (
                          <p className="edible-value">
                            <strong>食用建议：</strong>{item.edible_value}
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
        .search-section {
          margin-bottom: 20px;
        }
        .search-container {
          position: relative;
          display: flex;
          gap: 10px;
        }
        .search-input {
          flex: 1;
          padding: 14px 18px;
          font-size: 1rem;
          border: 2px solid #e5e7eb;
          border-radius: 12px;
          outline: none;
          transition: all 0.3s ease;
        }
        .search-input:focus {
          border-color: #667eea;
          box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
        }
        .search-btn {
          padding: 14px 24px;
          font-size: 1rem;
          font-weight: 600;
          color: white;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          border: none;
          border-radius: 12px;
          cursor: pointer;
          transition: all 0.3s ease;
        }
        .search-btn:hover {
          transform: translateY(-2px);
          box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
        }
        .suggestions-dropdown {
          position: absolute;
          top: 100%;
          left: 0;
          right: 0;
          margin-top: 5px;
          background: white;
          border: 1px solid #e5e7eb;
          border-radius: 12px;
          box-shadow: 0 10px 40px rgba(0,0,0,0.15);
          max-height: 300px;
          overflow-y: auto;
          z-index: 100;
        }
        .suggestion-item {
          padding: 12px 16px;
          display: flex;
          align-items: center;
          gap: 10px;
          cursor: pointer;
          transition: background 0.2s ease;
        }
        .suggestion-item:hover {
          background: #f3f4f6;
        }
        .suggestion-name {
          flex: 1;
          font-weight: 500;
        }
        .suggestion-type {
          padding: 2px 8px;
          border-radius: 10px;
          font-size: 0.75rem;
          font-weight: 500;
        }
        .suggestion-type.additive {
          background: #fef3c7;
          color: #92400e;
        }
        .suggestion-type.raw_material {
          background: #d1fae5;
          color: #065f46;
        }
        .suggestion-risk {
          font-size: 0.7rem;
        }
        .suggestion-risk.high { color: #dc2626; }
        .suggestion-risk.medium { color: #f59e0b; }
        .suggestion-risk.low { color: #10b981; }
        .suggestion-risk.safe { color: #3b82f6; }
        .search-results-section {
          margin-bottom: 30px;
          animation: fadeIn 0.5s ease;
        }
        .clear-search-btn {
          padding: 6px 12px;
          font-size: 0.85rem;
          color: #6b7280;
          background: #f3f4f6;
          border: none;
          border-radius: 8px;
          cursor: pointer;
          transition: all 0.2s ease;
        }
        .clear-search-btn:hover {
          background: #e5e7eb;
          color: #374151;
        }
        .no-results {
          text-align: center;
          padding: 40px;
          color: #6b7280;
        }
        .divider {
          text-align: center;
          margin: 20px 0;
          position: relative;
        }
        .divider::before {
          content: '';
          position: absolute;
          left: 0;
          right: 0;
          top: 50%;
          height: 1px;
          background: #e5e7eb;
        }
        .divider span {
          background: white;
          padding: 0 15px;
          color: #9ca3af;
          position: relative;
          font-size: 0.9rem;
        }
        .additive-card.highlighted,
        .raw-material-card.highlighted {
          animation: highlightPulse 2s ease;
        }
        @keyframes highlightPulse {
          0%, 100% { box-shadow: 0 2px 8px rgba(0,0,0,0.08); }
          50% { box-shadow: 0 0 0 4px #667eea, 0 4px 20px rgba(102, 126, 234, 0.3); }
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
        .raw-materials {
          margin-top: 25px;
        }
        .raw-material-card {
          background: white;
          border-radius: 12px;
          border-left: 4px solid #10b981;
          box-shadow: 0 2px 8px rgba(0,0,0,0.08);
          overflow: hidden;
          transition: transform 0.2s ease;
        }
        .raw-material-card:hover {
          transform: translateY(-2px);
          box-shadow: 0 4px 12px rgba(0,0,0,0.12);
        }
        .material-icon {
          width: 32px;
          height: 32px;
          border-radius: 8px;
        }
        .nutrition-info {
          margin: 10px 0;
          padding: 10px;
          background: #f0fdf4;
          border-radius: 8px;
        }
        .nutrition-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 5px;
          margin-top: 8px;
          font-size: 0.85rem;
          color: #166534;
        }
        .health-benefits {
          color: #059669;
        }
        .edible-value {
          color: #6b7280;
          font-style: italic;
        }
      `}</style>
    </div>
  );
}
