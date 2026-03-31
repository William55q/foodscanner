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

// SVG Icons
const SearchIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="11" cy="11" r="8" />
    <path d="m21 21-4.3-4.3" />
  </svg>
);

const UploadIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <polyline points="17 8 12 3 7 8" />
    <line x1="12" x2="12" y1="3" y2="15" />
  </svg>
);

const CloseIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M18 6 6 18" />
    <path d="m6 6 12 12" />
  </svg>
);

const AlertTriangleIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" />
    <path d="M12 9v4" />
    <path d="M12 17h.01" />
  </svg>
);

const AlertCircleIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10" />
    <line x1="12" x2="12" y1="8" y2="12" />
    <line x1="12" x2="12.01" y1="16" y2="16" />
  </svg>
);

const CheckCircleIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
    <polyline points="22 4 12 14.01 9 11.01" />
  </svg>
);

const FoodIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2" />
    <path d="M7 2v20" />
    <path d="M21 15V2v0a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7" />
  </svg>
);

const LeafIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
    <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
  </svg>
);

const QuestionIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10" />
    <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
    <path d="M12 17h.01" />
  </svg>
);

const XCircleIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10" />
    <path d="m15 9-6 6" />
    <path d="m9 9 6 6" />
  </svg>
);

const FlameIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
  </svg>
);

const MeatIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M15.5 2.5c2 0 4.5 2 4.5 4.5 0 .8-.2 1.5-.5 2" />
    <path d="M18 9c-2.5 2.5-6 3-9 3s-6.5-.5-9-3" />
    <path d="M6 13c-2.5 2.5-2.5 7 0 9.5" />
    <path d="M12 22c4-2 7-5 9-8" />
    <path d="M12 22c-4-2-7-5-9-8" />
  </svg>
);

const ButterIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 2a10 10 0 1 0 10 10 4 4 0 0 1-5-5 4 4 0 0 1-5-5" />
    <path d="M8.5 8.5v.01" />
    <path d="M16 15.5v.01" />
    <path d="M12 12v.01" />
    <path d="M11 17v.01" />
    <path d="M7 14v.01" />
  </svg>
);

const RiceIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 11v3a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1v-3" />
    <path d="M12 19H4a1 1 0 0 1-1-1v-2a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1h-3.3" />
    <path d="M6 11h12v2a6 6 0 0 1-6 6 6 6 0 0 1-6-6v-2z" />
    <path d="M6 11V7a6 6 0 0 1 12 0v4" />
  </svg>
);

const CandyIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="m9.5 7.5-2 2a4.95 4.95 0 1 0 7 7l2-2a4.95 4.95 0 1 0-7-7Z" />
    <path d="M14 6.5v.01" />
    <path d="M7.5 14v.01" />
    <path d="M3 10v.01" />
    <path d="M14.5 7.5v.01" />
    <path d="M7.5 7.5v.01" />
    <path d="m14 14 2 2a4.95 4.95 0 1 1-7 7l-2-2a4.95 4.95 0 1 1 7-7Z" />
    <path d="M21 10v.01" />
  </svg>
);

const ClearIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M18 6 6 18" />
    <path d="m6 6 12 12" />
  </svg>
);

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
      case 'high': return '#DC2626';
      case 'medium': return '#F59E0B';
      case 'low': return '#10B981';
      case 'safe': return '#0891B2';
      default: return '#6B7280';
    }
  };

  const getRiskBgColor = (level?: string) => {
    switch (level) {
      case 'high': return '#FEF2F2';
      case 'medium': return '#FFFBEB';
      case 'low': return '#ECFDF5';
      case 'safe': return '#ECFEFF';
      default: return '#F9FAFB';
    }
  };

  const getRiskLabel = (level?: string) => {
    switch (level) {
      case 'high': return '高风险';
      case 'medium': return '中风险';
      case 'low': return '低风险';
      case 'safe': return '安全';
      default: return '未知';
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

  const getNutritionIcon = (type: string) => {
    switch (type) {
      case 'calories': return <FlameIcon />;
      case 'protein': return <MeatIcon />;
      case 'fat': return <ButterIcon />;
      case 'carbohydrates': return <RiceIcon />;
      case 'sugar': return <CandyIcon />;
      default: return null;
    }
  };

  const matchedAdditives = results?.additives.filter((a) => a.in_database && a.ingredient_type === 'additive') || [];
  const matchedRawMaterials = results?.additives.filter((a) => a.in_database && a.ingredient_type === 'raw_material') || [];
  const unmatchedAdditives = results?.additives.filter((a) => !a.in_database) || [];
  const highRisk = matchedAdditives.filter((a) => a.risk_level === 'high');
  const mediumRisk = matchedAdditives.filter((a) => a.risk_level === 'medium');

  return (
    <>
      <Head>
        <title>FoodScan 健康配料分析助手</title>
        <meta name="description" content="扫描食品配料表，分析健康风险" />
        <link href="https://fonts.googleapis.com/css2?family=Fira+Code:wght@400;500;600;700&family=Fira+Sans:wght@300;400;500;600;700&display=swap" rel="stylesheet" />
      </Head>

      <div className="page-wrapper">
        <header className="header">
          <div className="header-content">
            <div className="logo-section">
              <div className="logo-icon">
                <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2" />
                  <path d="M7 2v20" />
                  <path d="M21 15V2v0a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7" />
                </svg>
              </div>
              <div>
                <h1 className="logo-title">FoodScan</h1>
                <p className="logo-subtitle">健康配料分析助手</p>
              </div>
            </div>
            <p className="header-description">上传食品包装图片，智能识别配料表并分析健康风险</p>
          </div>
        </header>

        <main className="main">
          {/* Search Section */}
          <section className="search-section">
            <div className="search-container" ref={suggestionsRef}>
              <div className="search-input-wrapper">
                <span className="search-input-icon"><SearchIcon /></span>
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
              </div>
              <button className="search-btn" onClick={() => handleSearch()}>
                <SearchIcon />
                <span>搜索</span>
              </button>

              {showSuggestions && searchSuggestions.length > 0 && (
                <div className="suggestions-dropdown">
                  {searchSuggestions.map((suggestion, idx) => (
                    <div
                      key={idx}
                      className="suggestion-item"
                      onClick={() => handleSuggestionClick(suggestion)}
                    >
                      <div className="suggestion-info">
                        <span className="suggestion-name">{suggestion.name}</span>
                        <span className={`suggestion-type ${suggestion.ingredient_type}`}>
                          {suggestion.ingredient_type === 'additive' ? (
                            <><FoodIcon /> 添加剂</>
                          ) : (
                            <><LeafIcon /> 原材料</>
                          )}
                        </span>
                      </div>
                      {suggestion.risk_level && suggestion.ingredient_type === 'additive' && (
                        <span
                          className="suggestion-risk"
                          style={{
                            backgroundColor: getRiskBgColor(suggestion.risk_level),
                            color: getRiskColor(suggestion.risk_level)
                          }}
                        >
                          {getRiskLabel(suggestion.risk_level)}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* Search Results */}
          {searchResults && (
            <section className="results-section">
              <div className="section-header">
                <div className="section-title-group">
                  <span className="section-icon"><SearchIcon /></span>
                  <h2 className="section-title">搜索结果</h2>
                </div>
                <div className="section-actions">
                  <span className="result-count-badge">
                    找到 {searchResults.length} 条结果
                  </span>
                  <button
                    className="clear-btn"
                    onClick={() => {
                      setSearchResults(null);
                      setSearchQuery('');
                    }}
                  >
                    <ClearIcon />
                    <span>清除</span>
                  </button>
                </div>
              </div>

              {searchResults.length > 0 ? (
                <div className="cards-grid">
                  {searchResults.map((item, idx) => (
                    <div
                      key={idx}
                      className={`info-card ${item.ingredient_type === 'raw_material' ? 'raw-material' : 'additive'}`}
                      style={{ borderLeftColor: item.ingredient_type === 'additive' ? getRiskColor(item.risk_level) : '#10B981' }}
                    >
                      <div className="card-header-custom">
                        <div className="card-title-group">
                          <span className="card-name">{item.name}</span>
                          {item.ingredient_type === 'additive' ? (
                            <span
                              className="risk-badge"
                              style={{
                                backgroundColor: getRiskBgColor(item.risk_level),
                                color: getRiskColor(item.risk_level)
                              }}
                            >
                              {getRiskLabel(item.risk_level)}
                            </span>
                          ) : (
                            <span className="type-badge raw-material-badge">
                              <LeafIcon /> 原材料
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="card-body-custom">
                        <div className="info-row">
                          <span className="info-label">分类</span>
                          <span className="info-value">{getCategoryLabel(item.category, item.ingredient_type)}</span>
                        </div>
                        {item.description && (
                          <p className="info-description">{item.description}</p>
                        )}
                        {item.ingredient_type === 'additive' && (
                          <>
                            {item.function && (
                              <div className="info-row">
                                <span className="info-label">功能</span>
                                <span className="info-value">{item.function}</span>
                              </div>
                            )}
                            {item.adi_value && (
                              <div className="info-row">
                                <span className="info-label">ADI值</span>
                                <span className="info-value">{item.adi_value} mg/kg bw/day</span>
                              </div>
                            )}
                            {item.risk_description && (
                              <div className="risk-description-box">
                                <AlertCircleIcon />
                                <span>{item.risk_description}</span>
                              </div>
                            )}
                          </>
                        )}
                        {item.ingredient_type === 'raw_material' && (
                          <>
                            {(item.calories || item.protein || item.fat || item.sugar) && (
                              <div className="nutrition-section">
                                <span className="info-label">营养成分 (每100g)</span>
                                <div className="nutrition-grid">
                                  {item.calories && (
                                    <div className="nutrition-item">
                                      <FlameIcon />
                                      <span>{item.calories} kcal</span>
                                    </div>
                                  )}
                                  {item.protein && (
                                    <div className="nutrition-item">
                                      <MeatIcon />
                                      <span>{item.protein}g</span>
                                    </div>
                                  )}
                                  {item.fat && (
                                    <div className="nutrition-item">
                                      <ButterIcon />
                                      <span>{item.fat}g</span>
                                    </div>
                                  )}
                                  {item.carbohydrates && (
                                    <div className="nutrition-item">
                                      <RiceIcon />
                                      <span>{item.carbohydrates}g</span>
                                    </div>
                                  )}
                                  {item.sugar && (
                                    <div className="nutrition-item">
                                      <CandyIcon />
                                      <span>{item.sugar}g</span>
                                    </div>
                                  )}
                                </div>
                              </div>
                            )}
                            {item.health_benefits && (
                              <div className="health-benefits">
                                <span className="info-label">健康价值</span>
                                <p>{item.health_benefits}</p>
                              </div>
                            )}
                            {item.edible_value && (
                              <div className="edible-value">
                                <span className="info-label">食用建议</span>
                                <p>{item.edible_value}</p>
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty-state">
                  <QuestionIcon />
                  <p>未找到匹配的配料</p>
                </div>
              )}
            </section>
          )}

          {/* Divider */}
          <div className="divider">
            <span className="divider-text">或上传图片识别</span>
          </div>

          {/* Upload Section */}
          <section className="upload-section">
            <div
              className={`upload-area ${isDragging ? 'dragging' : ''} ${selectedFile ? 'has-file' : ''}`}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
            >
              {!selectedFile ? (
                <div className="upload-content">
                  <div className="upload-icon-wrapper">
                    <UploadIcon />
                  </div>
                  <p className="upload-text">拖拽图片到这里，或点击选择文件</p>
                  <p className="upload-hint">支持 JPG、PNG 格式</p>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="file-input"
                  />
                </div>
              ) : (
                <div className="preview-wrapper">
                  <img src={previewUrl!} alt="预览" className="preview-image" />
                  <button
                    className="remove-btn"
                    onClick={() => {
                      setSelectedFile(null);
                      setPreviewUrl(null);
                      setResults(null);
                    }}
                  >
                    <CloseIcon />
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
                {isLoading ? (
                  <>
                    <span className="spinner"></span>
                    <span>分析中...</span>
                  </>
                ) : (
                  <>
                    <SearchIcon />
                    <span>开始分析</span>
                  </>
                )}
              </button>
            )}

            {error && (
              <div className="error-box">
                <AlertTriangleIcon />
                <span>{error}</span>
              </div>
            )}
          </section>

          {/* Analysis Results */}
          {results && (
            <section className="results-section">
              <div className="section-header">
                <div className="section-title-group">
                  <span className="section-icon">
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M3 3v18h18" />
                      <path d="m19 9-5 5-4-4-3 3" />
                    </svg>
                  </span>
                  <h2 className="section-title">分析结果</h2>
                </div>
                <span className="result-count-badge">
                  识别到 {results.additives.length} 种配料
                </span>
              </div>

              {/* Risk Warnings */}
              {(highRisk.length > 0 || mediumRisk.length > 0) && (
                <div className="risk-warnings">
                  {highRisk.length > 0 && (
                    <div className="risk-alert high">
                      <div className="risk-alert-header">
                        <AlertTriangleIcon />
                        <span className="risk-alert-title">高风险成分 ({highRisk.length})</span>
                      </div>
                      <div className="risk-items">
                        {highRisk.map((item, idx) => (
                          <span key={idx} className="risk-item">{item.name}</span>
                        ))}
                      </div>
                    </div>
                  )}
                  {mediumRisk.length > 0 && (
                    <div className="risk-alert medium">
                      <div className="risk-alert-header">
                        <AlertCircleIcon />
                        <span className="risk-alert-title">中风险成分 ({mediumRisk.length})</span>
                      </div>
                      <div className="risk-items">
                        {mediumRisk.map((item, idx) => (
                          <span key={idx} className="risk-item">{item.name}</span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Additives List */}
              {matchedAdditives.length > 0 && (
                <div className="additives-section">
                  <h3 className="subsection-title">
                    <FoodIcon />
                    <span>食品添加剂</span>
                  </h3>
                  <div className="cards-grid">
                    {matchedAdditives.map((item, idx) => (
                      <div
                        key={idx}
                        id={`card-${item.name}`}
                        className={`info-card additive ${highlightedCard === item.name ? 'highlighted' : ''}`}
                        style={{ borderLeftColor: getRiskColor(item.risk_level) }}
                      >
                        <div className="card-header-custom">
                          <div className="card-title-group">
                            <span className="card-name">{item.name}</span>
                            <span
                              className="risk-badge"
                              style={{
                                backgroundColor: getRiskBgColor(item.risk_level),
                                color: getRiskColor(item.risk_level)
                              }}
                            >
                              {getRiskLabel(item.risk_level)}
                            </span>
                          </div>
                        </div>
                        <div className="card-body-custom">
                          {item.function && (
                            <div className="info-row">
                              <span className="info-label">功能</span>
                              <span className="info-value">{item.function}</span>
                            </div>
                          )}
                          <div className="info-row">
                            <span className="info-label">分类</span>
                            <span className="info-value">{getCategoryLabel(item.category, item.ingredient_type)}</span>
                          </div>
                          {item.adi_value && (
                            <div className="info-row">
                              <span className="info-label">ADI值</span>
                              <span className="info-value">{item.adi_value} mg/kg bw/day</span>
                            </div>
                          )}
                          {item.description && (
                            <p className="info-description">{item.description}</p>
                          )}
                          {item.risk_description && (
                            <div className="risk-description-box">
                              <AlertCircleIcon />
                              <span>{item.risk_description}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Raw Materials List */}
              {matchedRawMaterials.length > 0 && (
                <div className="additives-section raw-materials">
                  <h3 className="subsection-title">
                    <LeafIcon />
                    <span>原材料</span>
                  </h3>
                  <div className="cards-grid">
                    {matchedRawMaterials.map((item, idx) => (
                      <div
                        key={idx}
                        id={`card-${item.name}`}
                        className={`info-card raw-material ${highlightedCard === item.name ? 'highlighted' : ''}`}
                      >
                        <div className="card-header-custom">
                          <div className="card-title-group">
                            <span className="card-name">{item.name}</span>
                            <span className="type-badge raw-material-badge">
                              <LeafIcon /> 原材料
                            </span>
                          </div>
                          {item.image_url && (
                            <img src={item.image_url} alt={item.name} className="material-icon" />
                          )}
                        </div>
                        <div className="card-body-custom">
                          <div className="info-row">
                            <span className="info-label">分类</span>
                            <span className="info-value">{getCategoryLabel(item.category, item.ingredient_type)}</span>
                          </div>
                          {item.description && (
                            <p className="info-description">{item.description}</p>
                          )}
                          {(item.calories || item.protein || item.fat || item.sugar) && (
                            <div className="nutrition-section">
                              <span className="info-label">营养成分 (每100g)</span>
                              <div className="nutrition-grid">
                                {item.calories && (
                                  <div className="nutrition-item">
                                    <FlameIcon />
                                    <span>{item.calories} kcal</span>
                                  </div>
                                )}
                                {item.protein && (
                                  <div className="nutrition-item">
                                    <MeatIcon />
                                    <span>{item.protein}g</span>
                                  </div>
                                )}
                                {item.fat && (
                                  <div className="nutrition-item">
                                    <ButterIcon />
                                    <span>{item.fat}g</span>
                                  </div>
                                )}
                                {item.carbohydrates && (
                                  <div className="nutrition-item">
                                    <RiceIcon />
                                    <span>{item.carbohydrates}g</span>
                                  </div>
                                )}
                                {item.sugar && (
                                  <div className="nutrition-item">
                                    <CandyIcon />
                                    <span>{item.sugar}g</span>
                                  </div>
                                )}
                              </div>
                            </div>
                          )}
                          {item.health_benefits && (
                            <div className="health-benefits">
                              <span className="info-label">健康价值</span>
                              <p>{item.health_benefits}</p>
                            </div>
                          )}
                          {item.edible_value && (
                            <div className="edible-value">
                              <span className="info-label">食用建议</span>
                              <p>{item.edible_value}</p>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Unmatched List */}
              {unmatchedAdditives.length > 0 && (
                <div className="unmatched-section">
                  <h3 className="subsection-title">
                    <QuestionIcon />
                    <span>未匹配成分</span>
                  </h3>
                  <div className="unmatched-tags">
                    {unmatchedAdditives.map((item, idx) => (
                      <span key={idx} className="unmatched-tag">
                        <XCircleIcon />
                        <span>{item.name}</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}
        </main>

        <footer className="footer">
          <p>FoodScan 健康配料分析助手</p>
        </footer>
      </div>

      <style jsx global>{`
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }

        :root {
          --primary: #0891B2;
          --primary-light: #22D3EE;
          --primary-bg: #ECFEFF;
          --cta: #059669;
          --text: #164E63;
          --text-muted: #64748B;
          --border: #E2E8F0;
          --bg: #F8FAFC;
          --white: #FFFFFF;
          --risk-high: #DC2626;
          --risk-high-bg: #FEF2F2;
          --risk-medium: #F59E0B;
          --risk-medium-bg: #FFFBEB;
          --risk-low: #10B981;
          --risk-low-bg: #ECFDF5;
          --radius: 12px;
          --radius-sm: 8px;
          --shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -2px rgba(0, 0, 0, 0.1);
          --shadow-lg: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -4px rgba(0, 0, 0, 0.1);
        }

        body {
          font-family: 'Fira Sans', -apple-system, BlinkMacSystemFont, sans-serif;
          background: linear-gradient(135deg, var(--primary-bg) 0%, #F0FDFA 100%);
          min-height: 100vh;
          color: var(--text);
        }

        .page-wrapper {
          min-height: 100vh;
          display: flex;
          flex-direction: column;
        }

        .header {
          background: var(--white);
          border-bottom: 1px solid var(--border);
          padding: 24px 0;
        }

        .header-content {
          max-width: 900px;
          margin: 0 auto;
          padding: 0 20px;
          text-align: center;
        }

        .logo-section {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 12px;
          margin-bottom: 12px;
        }

        .logo-icon {
          width: 48px;
          height: 48px;
          background: linear-gradient(135deg, var(--primary) 0%, var(--primary-light) 100%);
          border-radius: var(--radius);
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
        }

        .logo-title {
          font-family: 'Fira Code', monospace;
          font-size: 1.75rem;
          font-weight: 700;
          color: var(--text);
          letter-spacing: -0.5px;
        }

        .logo-subtitle {
          font-size: 0.875rem;
          color: var(--text-muted);
          font-weight: 500;
        }

        .header-description {
          color: var(--text-muted);
          font-size: 1rem;
        }

        .main {
          flex: 1;
          max-width: 900px;
          margin: 0 auto;
          padding: 32px 20px;
          width: 100%;
        }

        /* Search Section */
        .search-section {
          margin-bottom: 24px;
          position: relative;
          z-index: 10;
        }

        .search-container {
          position: relative;
          display: flex;
          gap: 12px;
        }

        .search-input-wrapper {
          flex: 1;
          position: relative;
        }

        .search-input-icon {
          position: absolute;
          left: 16px;
          top: 50%;
          transform: translateY(-50%);
          color: var(--text-muted);
          pointer-events: none;
        }

        .search-input {
          width: 100%;
          padding: 14px 18px 14px 48px;
          font-size: 1rem;
          font-family: inherit;
          border: 2px solid var(--border);
          border-radius: var(--radius);
          outline: none;
          background: var(--white);
          transition: all 0.2s ease;
        }

        .search-input:focus {
          border-color: var(--primary);
          box-shadow: 0 0 0 4px rgba(8, 145, 178, 0.1);
        }

        .search-btn {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 14px 24px;
          font-size: 1rem;
          font-weight: 600;
          font-family: inherit;
          color: white;
          background: linear-gradient(135deg, var(--primary) 0%, var(--primary-light) 100%);
          border: none;
          border-radius: var(--radius);
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .search-btn:hover {
          transform: translateY(-1px);
          box-shadow: var(--shadow-lg);
        }

        .search-btn:active {
          transform: translateY(0);
        }

        /* Suggestions Dropdown */
        .suggestions-dropdown {
          position: absolute;
          top: calc(100% + 8px);
          left: 0;
          right: 90px;
          background: var(--white);
          border: 1px solid var(--border);
          border-radius: var(--radius);
          box-shadow: var(--shadow-lg);
          max-height: 320px;
          overflow-y: auto;
          z-index: 100;
        }

        .suggestion-item {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 12px 16px;
          cursor: pointer;
          transition: background 0.15s ease;
          border-bottom: 1px solid var(--border);
        }

        .suggestion-item:last-child {
          border-bottom: none;
        }

        .suggestion-item:hover {
          background: var(--primary-bg);
        }

        .suggestion-info {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .suggestion-name {
          font-weight: 500;
          color: var(--text);
        }

        .suggestion-type {
          display: flex;
          align-items: center;
          gap: 4px;
          padding: 2px 8px;
          border-radius: 6px;
          font-size: 0.75rem;
          font-weight: 500;
        }

        .suggestion-type.additive {
          background: #FEF3C7;
          color: #92400E;
        }

        .suggestion-type.raw_material {
          background: var(--risk-low-bg);
          color: #065F46;
        }

        .suggestion-risk {
          padding: 2px 8px;
          border-radius: 6px;
          font-size: 0.75rem;
          font-weight: 600;
        }

        /* Section Styles */
        .results-section {
          margin-bottom: 32px;
          animation: fadeIn 0.3s ease;
        }

        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .section-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 20px;
          padding-bottom: 16px;
          border-bottom: 2px solid var(--border);
        }

        .section-title-group {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .section-icon {
          color: var(--primary);
          display: flex;
        }

        .section-title {
          font-family: 'Fira Code', monospace;
          font-size: 1.25rem;
          font-weight: 600;
          color: var(--text);
        }

        .section-actions {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .result-count-badge {
          background: var(--primary-bg);
          color: var(--primary);
          padding: 6px 14px;
          border-radius: 20px;
          font-size: 0.875rem;
          font-weight: 600;
        }

        .clear-btn {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 6px 12px;
          font-size: 0.875rem;
          font-weight: 500;
          font-family: inherit;
          color: var(--text-muted);
          background: var(--bg);
          border: 1px solid var(--border);
          border-radius: var(--radius-sm);
          cursor: pointer;
          transition: all 0.15s ease;
        }

        .clear-btn:hover {
          background: var(--risk-high-bg);
          color: var(--risk-high);
          border-color: var(--risk-high);
        }

        /* Cards Grid */
        .cards-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
          gap: 16px;
        }

        .info-card {
          background: var(--white);
          border-radius: var(--radius);
          border-left: 4px solid;
          box-shadow: var(--shadow);
          overflow: hidden;
          transition: all 0.2s ease;
        }

        .info-card:hover {
          transform: translateY(-2px);
          box-shadow: var(--shadow-lg);
        }

        .info-card.highlighted {
          animation: highlightPulse 2s ease;
        }

        @keyframes highlightPulse {
          0%, 100% { box-shadow: var(--shadow); }
          50% { box-shadow: 0 0 0 4px var(--primary), var(--shadow-lg); }
        }

        .card-header-custom {
          padding: 16px;
          border-bottom: 1px solid var(--border);
        }

        .card-title-group {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
        }

        .card-name {
          font-family: 'Fira Code', monospace;
          font-weight: 600;
          font-size: 1rem;
          color: var(--text);
        }

        .risk-badge {
          padding: 4px 10px;
          border-radius: 6px;
          font-size: 0.75rem;
          font-weight: 600;
          white-space: nowrap;
        }

        .type-badge {
          display: flex;
          align-items: center;
          gap: 4px;
          padding: 4px 10px;
          border-radius: 6px;
          font-size: 0.75rem;
          font-weight: 600;
        }

        .raw-material-badge {
          background: var(--risk-low-bg);
          color: #065F46;
        }

        .card-body-custom {
          padding: 16px;
        }

        .info-row {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 8px;
          gap: 12px;
        }

        .info-label {
          font-size: 0.875rem;
          color: var(--text-muted);
          font-weight: 500;
          flex-shrink: 0;
        }

        .info-value {
          font-size: 0.875rem;
          color: var(--text);
          text-align: right;
        }

        .info-description {
          font-size: 0.875rem;
          color: var(--text-muted);
          line-height: 1.5;
          margin-top: 8px;
        }

        .risk-description-box {
          display: flex;
          align-items: flex-start;
          gap: 8px;
          padding: 10px 12px;
          background: var(--risk-high-bg);
          border-radius: var(--radius-sm);
          margin-top: 12px;
          color: var(--risk-high);
          font-size: 0.875rem;
        }

        .risk-description-box svg {
          flex-shrink: 0;
          margin-top: 2px;
        }

        /* Nutrition Section */
        .nutrition-section {
          margin-top: 12px;
        }

        .nutrition-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 6px;
          margin-top: 8px;
        }

        .nutrition-item {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 6px 10px;
          background: var(--risk-low-bg);
          border-radius: 6px;
          font-size: 0.8rem;
          color: #065F46;
        }

        .health-benefits, .edible-value {
          margin-top: 12px;
        }

        .health-benefits p {
          font-size: 0.875rem;
          color: #059669;
          line-height: 1.5;
          margin-top: 6px;
        }

        .edible-value p {
          font-size: 0.875rem;
          color: var(--text-muted);
          font-style: italic;
          line-height: 1.5;
          margin-top: 6px;
        }

        .material-icon {
          width: 32px;
          height: 32px;
          border-radius: var(--radius-sm);
          object-fit: cover;
        }

        /* Divider */
        .divider {
          text-align: center;
          margin: 32px 0;
          position: relative;
        }

        .divider::before {
          content: '';
          position: absolute;
          left: 0;
          right: 0;
          top: 50%;
          height: 1px;
          background: var(--border);
        }

        .divider-text {
          background: var(--bg);
          padding: 0 20px;
          color: var(--text-muted);
          position: relative;
          font-size: 0.875rem;
          font-weight: 500;
        }

        /* Upload Section */
        .upload-section {
          margin-bottom: 32px;
          position: relative;
        }

        .upload-area {
          position: relative;
          border: 2px dashed var(--border);
          border-radius: var(--radius);
          padding: 48px 24px;
          text-align: center;
          cursor: pointer;
          transition: all 0.2s ease;
          background: var(--white);
        }

        .upload-area.dragging {
          border-color: var(--primary);
          background: var(--primary-bg);
        }

        .upload-area.has-file {
          padding: 24px;
        }

        .upload-content {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 12px;
        }

        .upload-icon-wrapper {
          width: 72px;
          height: 72px;
          background: var(--primary-bg);
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          color: var(--primary);
        }

        .upload-text {
          font-size: 1.1rem;
          font-weight: 500;
          color: var(--text);
        }

        .upload-hint {
          font-size: 0.875rem;
          color: var(--text-muted);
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

        .preview-wrapper {
          position: relative;
          display: inline-block;
        }

        .preview-image {
          max-width: 100%;
          max-height: 300px;
          border-radius: var(--radius);
          object-fit: contain;
        }

        .remove-btn {
          position: absolute;
          top: -12px;
          right: -12px;
          width: 32px;
          height: 32px;
          border-radius: 50%;
          background: var(--risk-high);
          color: white;
          border: 2px solid var(--white);
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all 0.15s ease;
        }

        .remove-btn:hover {
          background: #B91C1C;
          transform: scale(1.1);
        }

        .submit-btn {
          width: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          padding: 16px;
          margin-top: 16px;
          font-size: 1.1rem;
          font-weight: 600;
          font-family: inherit;
          color: white;
          background: linear-gradient(135deg, var(--cta) 0%, #10B981 100%);
          border: none;
          border-radius: var(--radius);
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .submit-btn:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 10px 30px rgba(5, 150, 105, 0.3);
        }

        .submit-btn.loading {
          opacity: 0.8;
          cursor: not-allowed;
        }

        .spinner {
          width: 20px;
          height: 20px;
          border: 2px solid rgba(255, 255, 255, 0.3);
          border-top-color: white;
          border-radius: 50%;
          animation: spin 0.8s linear infinite;
        }

        @keyframes spin {
          to { transform: rotate(360deg); }
        }

        .error-box {
          display: flex;
          align-items: center;
          gap: 10px;
          margin-top: 16px;
          padding: 14px 16px;
          background: var(--risk-high-bg);
          border: 1px solid #FECACA;
          border-radius: var(--radius);
          color: var(--risk-high);
          font-size: 0.9rem;
        }

        /* Additives Section */
        .additives-section {
          margin-bottom: 24px;
        }

        .additives-section.raw-materials {
          margin-top: 24px;
        }

        .subsection-title {
          display: flex;
          align-items: center;
          gap: 8px;
          font-family: 'Fira Code', monospace;
          font-size: 1rem;
          font-weight: 600;
          color: var(--text);
          margin-bottom: 16px;
        }

        .subsection-title svg {
          color: var(--primary);
        }

        .additives-section.raw-materials .subsection-title svg {
          color: var(--risk-low);
        }

        /* Risk Warnings */
        .risk-warnings {
          margin-bottom: 24px;
        }

        .risk-alert {
          padding: 16px 20px;
          border-radius: var(--radius);
          margin-bottom: 12px;
        }

        .risk-alert.high {
          background: var(--risk-high-bg);
          border: 1px solid #FECACA;
        }

        .risk-alert.medium {
          background: var(--risk-medium-bg);
          border: 1px solid #FDE68A;
        }

        .risk-alert-header {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 12px;
        }

        .risk-alert.high .risk-alert-header {
          color: var(--risk-high);
        }

        .risk-alert.medium .risk-alert-header {
          color: var(--risk-medium);
        }

        .risk-alert-title {
          font-weight: 600;
          font-size: 0.95rem;
        }

        .risk-items {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }

        .risk-item {
          background: white;
          padding: 6px 14px;
          border-radius: 20px;
          font-size: 0.875rem;
          font-weight: 500;
          color: var(--text);
        }

        /* Unmatched Section */
        .unmatched-section {
          margin-top: 24px;
          padding-top: 24px;
          border-top: 1px solid var(--border);
        }

        .unmatched-tags {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
        }

        .unmatched-tag {
          display: flex;
          align-items: center;
          gap: 6px;
          background: var(--bg);
          color: var(--text-muted);
          padding: 8px 14px;
          border-radius: 20px;
          font-size: 0.875rem;
        }

        .unmatched-tag svg {
          color: #94A3B8;
        }

        /* Empty State */
        .empty-state {
          text-align: center;
          padding: 48px 24px;
          background: var(--white);
          border-radius: var(--radius);
          border: 1px solid var(--border);
        }

        .empty-state svg {
          color: var(--text-muted);
          margin-bottom: 12px;
        }

        .empty-state p {
          color: var(--text-muted);
          font-size: 1rem;
        }

        /* Footer */
        .footer {
          text-align: center;
          padding: 24px;
          color: var(--text-muted);
          font-size: 0.875rem;
          border-top: 1px solid var(--border);
          background: var(--white);
        }

        /* Responsive */
        @media (max-width: 640px) {
          .search-container {
            flex-direction: column;
          }

          .suggestions-dropdown {
            right: 0;
          }

          .section-header {
            flex-direction: column;
            align-items: flex-start;
            gap: 12px;
          }

          .cards-grid {
            grid-template-columns: 1fr;
          }

          .nutrition-grid {
            grid-template-columns: 1fr;
          }
        }

        /* Reduced motion */
        @media (prefers-reduced-motion: reduce) {
          * {
            animation-duration: 0.01ms !important;
            animation-iteration-count: 1 !important;
            transition-duration: 0.01ms !important;
          }
        }
      `}</style>
    </>
  );
}
