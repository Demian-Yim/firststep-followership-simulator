
import React, { useState, useEffect, useRef } from 'react';
import { GoogleGenAI } from '@google/genai';
import { 
  FollowerType, 
  DiagnosticResult, 
  SimulationResult,
  Situation 
} from './types';
import { 
  DIAGNOSTIC_QUESTIONS, 
  SIMULATION_SITUATIONS 
} from './constants';

const App: React.FC = () => {
  const [step, setStep] = useState<'welcome' | 'diagnostic' | 'result' | 'simulation' | 'feedback' | 'final'>('welcome');
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [showTutorial, setShowTutorial] = useState(false);
  const [name, setName] = useState('');
  const [scores, setScores] = useState<Record<number, number>>({});
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [diagResult, setDiagResult] = useState<DiagnosticResult | null>(null);
  const [selectedSituation, setSelectedSituation] = useState<Situation | null>(null);
  const [simulationResult, setSimulationResult] = useState<SimulationResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const reportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark') setIsDarkMode(true);
    if (!localStorage.getItem('tutorial_done')) setShowTutorial(true);
  }, []);

  const toggleTheme = () => {
    setIsDarkMode(!isDarkMode);
    localStorage.setItem('theme', !isDarkMode ? 'dark' : 'light');
  };

  const handleSkipTutorial = () => {
    setShowTutorial(false);
    localStorage.setItem('tutorial_done', 'true');
  };

  const calculateResult = () => {
    const contributionQ = DIAGNOSTIC_QUESTIONS.filter(q => q.category === 'contribution').map(q => q.id);
    const criticismQ = DIAGNOSTIC_QUESTIONS.filter(q => q.category === 'criticism').map(q => q.id);
    
    // 점수가 모두 입력되었는지 확인
    const allAnswered = DIAGNOSTIC_QUESTIONS.every(q => scores[q.id] !== undefined);
    if (!allAnswered) {
      alert("모든 문항에 답변해주세요!");
      return;
    }

    const contribAvg = contributionQ.reduce((acc, id) => acc + (scores[id] || 0), 0) / contributionQ.length;
    const critAvg = criticismQ.reduce((acc, id) => acc + (scores[id] || 0), 0) / criticismQ.length;

    let type: FollowerType;
    if (contribAvg >= 3.5 && critAvg >= 3.5) type = FollowerType.PARTNER;
    else if (contribAvg >= 3.5 && critAvg < 3.5) type = FollowerType.YES_MAN;
    else if (contribAvg < 3.5 && critAvg >= 3.5) type = FollowerType.ALIENTATED;
    else type = FollowerType.SHEEP;

    setDiagResult({ name, contributionScore: contribAvg, criticismScore: critAvg, type });
    setStep('result');
  };

  const handleScoreSelect = (val: number) => {
    const qId = DIAGNOSTIC_QUESTIONS[currentQuestionIndex].id;
    const newScores = { ...scores, [qId]: val };
    setScores(newScores);
    
    // 마지막 문항이 아닐 경우 다음 문항으로 이동
if (currentQuestionIndex < DIAGNOSTIC_QUESTIONS.length) {      setTimeout(() => setCurrentQuestionIndex(prev => prev + 1), 200);
    } 
  };

  const generateAIFeedback = async (situation: Situation, optionId: string) => {
    setIsLoading(true);
    const option = situation.options.find(o => o.id === optionId);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `
          신입사원 ${name}님의 팔로워십 시뮬레이션 결과 분석입니다.
          현재 유형: ${diagResult?.type}
          상황: ${situation.title}
          선택한 행동: ${option?.text}

          신입사원 교육 전문가로서 대학생이나 사회초년생이 명확하게 이해할 수 있도록 다음 내용을 포함해 1000자 내외로 상세히 작성하세요:
          1. [선택의 의미] 이 선택이 조직 심리학적으로 어떤 태도(공헌력, 비판력)를 반영하는가?
          2. [결과 분석] 이 행동이 팀 성과와 동료 관계에 미치는 단기적/장기적 영향
          3. [유형 맞춤 조언] ${diagResult?.type}로서의 장점을 살리면서 단점을 보완하는 구체적 방법
          4. [현장 적용] 내일 당장 실천할 수 있는 구체적인 행동 지침
          5. [격려] 신입사원의 열정을 응원하는 따뜻하고 명확한 메시지
        `,
      });

      // API 응답 객체에서 text 속성 직접 접근 (SDK 가이드 준수)
      const aiText = response.text || '분석 결과를 생성할 수 없습니다.';

      setSimulationResult({
        situationTitle: situation.title,
        selectedOption: option?.text || '',
        aiFeedback: aiText
      });
      setStep('feedback');
    } catch (error) {
      console.error("AI Feedback Error:", error);
      setSimulationResult({
        situationTitle: situation.title,
        selectedOption: option?.text || '',
        aiFeedback: "AI 분석을 불러오는 중에 오류가 발생했습니다. 하지만 당신의 선택은 조직의 발전을 위한 훌륭한 시도였습니다. 다음 단계로 넘어가 최종 리포트를 확인해 보세요."
      });
      setStep('feedback');
    } finally {
      setIsLoading(false);
    }
  };

  const downloadPDF = async () => {
    if (!reportRef.current) return;
    try {
      const canvas = await (window as any).html2canvas(reportRef.current, { scale: 2 });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new (window as any).jspdf.jsPDF('p', 'mm', 'a4');
      const imgProps = pdf.getImageProperties(imgData);
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`팔로워십_진단리포트_${name}.pdf`);
    } catch (e) {
      console.error("PDF Download Error:", e);
      alert("리포트 저장 중 오류가 발생했습니다.");
    }
  };

  const currentQuestion = DIAGNOSTIC_QUESTIONS[currentQuestionIndex];
  const isLastQuestion = currentQuestionIndex === DIAGNOSTIC_QUESTIONS.length - 1;

  return (
    <div className={`min-h-screen flex flex-col transition-colors duration-500 ${isDarkMode ? 'bg-slate-950 text-slate-100' : 'bg-white text-slate-800'}`}>
      {showTutorial && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
          <div className={`max-w-lg w-full p-8 marker-card ${isDarkMode ? 'bg-slate-800' : 'bg-white'}`}>
            <h2 className="text-3xl font-header mb-6 text-indigo-600">반갑습니다, {name || '학습자'}님! 👋</h2>
            <div className="space-y-4 mb-8 text-readable text-lg">
              <p>본 플랫폼은 <span className="marker-highlight font-bold text-indigo-700">신입사원의 핵심 역량인 팔로워십</span>을 진단하고 실습하는 도구입니다.</p>
              <div className="bg-slate-50 dark:bg-slate-900 p-4 rounded-xl space-y-3">
                <p>📊 <span className="font-bold">진단:</span> 8개 문항을 통해 나의 기본 성향을 파악합니다.</p>
                <p>💡 <span className="font-bold">해설:</span> 점수가 의미하는 공헌력과 비판력을 이해합니다.</p>
                <p>🎯 <span className="font-bold">실습:</span> 실제 업무 현장에서의 최적의 대응을 훈련합니다.</p>
                <p>🤖 <span className="font-bold">AI 코칭:</span> Gemini AI가 당신만을 위한 맞춤 조언을 제공합니다.</p>
              </div>
            </div>
            <button onClick={handleSkipTutorial} className="w-full py-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xl transition-all shadow-lg active:scale-95">시작하기</button>
          </div>
        </div>
      )}

      <header className={`sticky top-0 z-40 w-full px-6 py-4 flex justify-between items-center bg-white/90 dark:bg-slate-900/90 backdrop-blur-lg border-b-2 border-slate-200 dark:border-slate-800`}>
        <div className="flex items-center gap-3">
          <div className="bg-indigo-600 text-white p-2 rounded-lg font-header text-xl shadow-md">F</div>
          <h1 className="text-2xl font-header tracking-tight">FirstStep <span className="text-indigo-600">Followership</span></h1>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => setShowTutorial(true)} className="text-sm font-bold px-4 py-2 rounded-lg border-2 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">도움말</button>
          <button onClick={toggleTheme} className="p-2 border-2 border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">{isDarkMode ? '☀️' : '🌙'}</button>
        </div>
      </header>

      <main className="flex-grow max-w-3xl mx-auto w-full p-6 md:p-12 text-readable">
        {step === 'welcome' && (
          <div className="flex flex-col items-center text-center animate-fadeIn py-12">
            <h2 className="text-4xl md:text-5xl font-header mb-6 text-slate-900 dark:text-white leading-tight">
              신입사원의 경쟁력,<br/>
              <span className="text-indigo-600">스마트한 팔로워십</span>
            </h2>
            <p className="text-xl text-slate-500 dark:text-slate-400 mb-12 max-w-lg">
              단순히 시키는 일을 잘하는 것을 넘어,<br/>리더와 시너지를 내는 협력자로 거듭나세요.
            </p>
            
            <div className={`w-full max-w-md p-10 marker-card`}>
              <div className="text-left space-y-4 mb-8">
                <label className="text-sm font-bold text-slate-400 uppercase tracking-widest">학습자 이름</label>
                <input 
                  type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="성함을 입력해주세요"
                  className={`w-full px-4 py-4 text-xl border-2 rounded-xl outline-none transition-all ${isDarkMode ? 'bg-slate-800 border-slate-700 text-white focus:border-indigo-600' : 'bg-slate-50 border-slate-200 focus:border-indigo-600'}`}
                />
              </div>
              <button 
                onClick={() => name.trim() && setStep('diagnostic')} 
                disabled={!name.trim()} 
                className="w-full py-5 bg-indigo-600 text-white font-bold text-2xl rounded-xl shadow-xl hover:bg-indigo-700 disabled:bg-slate-200 transition-all active:scale-95"
              >
                진단 시작
              </button>
            </div>
          </div>
        )}

        {step === 'diagnostic' && (
          <div className="flex flex-col items-center py-10">
            <div className="w-full bg-slate-200 dark:bg-slate-800 h-2 rounded-full mb-12 overflow-hidden">
              <div className="bg-indigo-600 h-full transition-all duration-500" style={{ width: `${((currentQuestionIndex + 1) / DIAGNOSTIC_QUESTIONS.length) * 100}%` }}></div>
            </div>
            
            <div key={currentQuestion.id} className={`w-full p-10 marker-card animate-slideIn relative ${isDarkMode ? 'bg-slate-900' : 'bg-white'}`}>
              <div className="flex justify-between items-center mb-8">
                <span className="text-indigo-600 font-bold px-3 py-1 bg-indigo-50 dark:bg-indigo-900/30 rounded-lg text-sm">진단 문항 {currentQuestionIndex + 1} / {DIAGNOSTIC_QUESTIONS.length}</span>
              </div>
              <h3 className="text-2xl md:text-3xl font-bold mb-12 leading-tight text-center">"{currentQuestion.text}"</h3>
              
              <div className="grid grid-cols-5 gap-3">
                {[1, 2, 3, 4, 5].map(val => (
                  <button 
                    key={val} 
                    onClick={() => handleScoreSelect(val)}
                    className="flex flex-col items-center gap-3 group"
                  >
                    <div className={`w-full aspect-square flex items-center justify-center text-2xl font-bold border-2 rounded-xl transition-all ${
                      scores[currentQuestion.id] === val 
                        ? 'bg-indigo-600 border-indigo-600 text-white scale-105 shadow-md' 
                        : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-400 hover:border-indigo-400'
                    }`}>
                      {val}
                    </div>
                  </button>
                ))}
              </div>
              <div className="flex justify-between mt-6 px-2 text-sm font-bold text-slate-400">
                <span>전혀 아님 (1점)</span>
                <span>매우 그러함 (5점)</span>
              </div>

              {isLastQuestion && scores[currentQuestion.id] && (
                <div className="mt-12 text-center animate-fadeIn">
                  <button 
                    onClick={calculateResult} 
                    className="px-12 py-5 bg-indigo-600 text-white font-bold text-2xl rounded-xl shadow-xl hover:bg-indigo-700 transition-all active:scale-95"
                  >
                    진단 결과 보기
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {step === 'result' && diagResult && (
          <div className="animate-fadeIn space-y-10 text-center py-6">
            <div className="marker-card p-10 space-y-8">
              <div className="space-y-2">
                <p className="text-indigo-600 font-bold uppercase tracking-widest text-sm">분석 완료</p>
                <h2 className="text-4xl md:text-5xl font-header text-slate-900 dark:text-white">{diagResult.type}</h2>
              </div>
              
              <div className="grid md:grid-cols-2 gap-6">
                <div className="p-6 bg-indigo-50 dark:bg-indigo-900/20 rounded-2xl border-2 border-indigo-100 dark:border-indigo-800 text-left">
                  <p className="font-bold text-indigo-700 dark:text-indigo-400 mb-1">⚡ 공헌력 (Contribution)</p>
                  <p className="text-4xl font-header text-indigo-600">{diagResult.contributionScore.toFixed(1)} <span className="text-sm font-normal opacity-50">/ 5.0</span></p>
                  <p className="text-sm text-slate-500 mt-2">조직의 목표 달성을 위해 적극적으로 업무에 몰입하고 동료를 돕는 실행 능력을 뜻합니다.</p>
                </div>
                <div className="p-6 bg-pink-50 dark:bg-pink-900/20 rounded-2xl border-2 border-pink-100 dark:border-pink-800 text-left">
                  <p className="font-bold text-pink-700 dark:text-pink-400 mb-1">⚖️ 비판력 (Criticism)</p>
                  <p className="text-4xl font-header text-pink-600">{diagResult.criticismScore.toFixed(1)} <span className="text-sm font-normal opacity-50">/ 5.0</span></p>
                  <p className="text-sm text-slate-500 mt-2">상황을 객관적으로 분석하고 정당한 대안을 제시하는 독립적 사고력을 뜻합니다.</p>
                </div>
              </div>
              
              <div className="bg-slate-50 dark:bg-slate-800 p-8 rounded-2xl text-left border-2 border-slate-100">
                <h4 className="font-bold text-lg mb-4 flex items-center gap-2">📑 나의 팔로워십 리포트</h4>
                <div className="text-lg leading-relaxed text-slate-700 dark:text-slate-300 space-y-4">
                   {diagResult.type === FollowerType.PARTNER && (
                     <p>당신은 <span className="marker-highlight font-bold">협력자형 팔로워</span>입니다. 높은 열정과 비판적 사고를 모두 갖추었습니다. 리더에게 맹목적으로 의존하지 않으면서도, 팀의 성공을 위해 가장 앞장서서 행동하는 핵심 인재입니다.</p>
                   )}
                   {diagResult.type === FollowerType.YES_MAN && (
                     <p>당신은 <span className="marker-highlight font-bold">종속자형 팔로워</span>입니다. 성실하고 지시 이행력이 뛰어난 팀의 활력소입니다. 하지만 리더의 의견에 무조건 따르기보다, 더 나은 방향을 위한 '정중한 제언'을 연습한다면 더 크게 성장할 것입니다.</p>
                   )}
                   {diagResult.type === FollowerType.ALIENTATED && (
                     <p>당신은 <span className="marker-highlight font-bold">파괴자형(소외형) 팔로워</span>입니다. 비판적 분석력이 뛰어나 문제점을 잘 발견합니다. 다만, 발견한 문제를 비난하기보다 실제 실행을 통해 해결하려는 노력을 더한다면 최고의 브레인이 될 것입니다.</p>
                   )}
                   {diagResult.type === FollowerType.SHEEP && (
                     <p>당신은 <span className="marker-highlight font-bold">도피자형(수동형) 팔로워</span>입니다. 현재는 주어진 업무 이상의 책임이나 목소리를 내는 것을 조심스러워하고 있습니다. 작은 주도성부터 실천하며 업무 범위를 넓혀보는 연습이 필요합니다.</p>
                   )}
                </div>
              </div>
            </div>
            <button 
              onClick={() => setStep('simulation')} 
              className="w-full max-w-md py-5 bg-indigo-600 text-white font-bold text-2xl rounded-xl shadow-xl hover:bg-indigo-700 transition-all active:scale-95"
            >
              실전 시뮬레이션 이동
            </button>
          </div>
        )}

        {step === 'simulation' && (
          <div className="animate-fadeIn space-y-10 py-6">
            <h3 className="text-3xl font-header text-center mb-10"><span className="marker-highlight">시나리오</span>를 선택하여 실습하세요</h3>
            <div className="grid gap-6">
              {SIMULATION_SITUATIONS.map(sit => (
                <button 
                  key={sit.id} onClick={() => setSelectedSituation(sit)} 
                  className={`p-8 marker-card text-left transition-all ${selectedSituation?.id === sit.id ? 'border-indigo-600 bg-indigo-50 dark:bg-slate-900 shadow-inner' : 'hover:border-indigo-400'}`}
                >
                  <p className="text-indigo-600 font-bold mb-2">상황 0{sit.id}</p>
                  <h4 className="text-2xl font-bold mb-4">{sit.title}</h4>
                  <p className="text-lg text-slate-500 dark:text-slate-400 leading-snug">{sit.description}</p>
                </button>
              ))}
            </div>
            {selectedSituation && (
              <div className="animate-fadeIn p-10 marker-card bg-indigo-600 text-white space-y-8 mt-12 shadow-2xl">
                <h4 className="text-2xl font-bold">당신이라면 어떻게 행동하시겠습니까?</h4>
                <div className="grid gap-4">
                  {selectedSituation.options.map(opt => (
                    <button 
                      key={opt.id} onClick={() => generateAIFeedback(selectedSituation, opt.id)} 
                      className="p-5 border-2 border-white/30 rounded-xl bg-white/10 hover:bg-white/20 text-left text-xl font-bold flex items-center gap-5 transition-all active:scale-95"
                    >
                      <span className="w-10 h-10 rounded-lg bg-white text-indigo-600 flex items-center justify-center flex-shrink-0 text-xl font-black shadow-md">{opt.id}</span>
                      {opt.text}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {(isLoading || (step === 'feedback' && simulationResult)) && (
          <div className="animate-fadeIn py-12">
            {isLoading ? (
              <div className="flex flex-col items-center py-24 gap-8">
                <div className="w-16 h-16 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
                <p className="text-2xl font-bold animate-pulse text-indigo-600">Gemini AI 코치가 분석 중입니다...</p>
              </div>
            ) : (
              <div className="space-y-10">
                <div className={`p-10 marker-card border-l-[12px] border-indigo-600`}>
                  <div className="flex justify-between items-center mb-10 border-b-2 border-slate-100 dark:border-slate-800 pb-6">
                    <span className="text-2xl font-header text-indigo-600">AI 심층 피드백</span>
                    <span className="text-slate-400 font-bold">{diagResult?.name} 님을 위한 조언</span>
                  </div>
                  <div className="space-y-10">
                    <div className="grid md:grid-cols-2 gap-6">
                      <div className="p-6 bg-slate-50 dark:bg-slate-800 rounded-xl border-2 border-slate-100 dark:border-slate-700">
                        <p className="text-sm font-bold text-slate-400 mb-2 uppercase tracking-wide">상황</p>
                        <p className="text-xl font-bold">{simulationResult?.situationTitle}</p>
                      </div>
                      <div className="p-6 bg-slate-50 dark:bg-slate-800 rounded-xl border-2 border-slate-100 dark:border-slate-700">
                        <p className="text-sm font-bold text-slate-400 mb-2 uppercase tracking-wide">나의 대처</p>
                        <p className="text-xl font-bold">{simulationResult?.selectedOption}</p>
                      </div>
                    </div>
                    <div className="prose prose-slate dark:prose-invert max-w-none">
                      <div className="text-lg leading-loose text-slate-700 dark:text-slate-300 whitespace-pre-wrap">{simulationResult?.aiFeedback}</div>
                    </div>
                  </div>
                </div>
                <button 
                  onClick={() => setStep('final')} 
                  className="w-full py-6 bg-indigo-600 text-white font-bold text-2xl rounded-xl shadow-xl hover:bg-indigo-700 transition-all active:scale-95"
                >
                  최종 수료 리포트 확인
                </button>
              </div>
            )}
          </div>
        )}

        {step === 'final' && diagResult && (
          <div className="animate-fadeIn space-y-12 pb-24">
            <div className="flex justify-center gap-4">
              <button onClick={downloadPDF} className="flex items-center gap-3 px-8 py-4 bg-emerald-600 text-white rounded-xl font-bold text-xl hover:bg-emerald-700 shadow-xl transition-all active:scale-95">
                <span>📄 PDF 리포트 다운로드</span>
              </button>
            </div>

            <div ref={reportRef} className={`p-12 marker-card relative overflow-hidden bg-white text-slate-900`}>
              <div className="text-center mb-16 border-b-4 border-slate-100 pb-12">
                <div className="w-20 h-20 bg-indigo-600 rounded-2xl mx-auto mb-6 flex items-center justify-center text-4xl text-white shadow-xl">🎓</div>
                <h2 className="text-4xl font-header mb-2 tracking-tight">팔로워십 교육 수료 리포트</h2>
                <p className="text-slate-400 font-bold text-lg uppercase tracking-widest">Followership Achievement Report</p>
              </div>

              <div className="grid md:grid-cols-3 gap-10 mb-16">
                <div className="md:col-span-1 p-8 border-2 border-slate-900 text-center rounded-xl bg-slate-50">
                  <p className="font-bold text-indigo-600 text-lg mb-4">학습자 최종 유형</p>
                  <h4 className="text-2xl font-header mb-8">{diagResult.type}</h4>
                  <div className="space-y-4">
                    <div className="flex justify-between text-sm font-bold"><span>공헌력</span> <span>{(diagResult.contributionScore*20).toFixed(0)} / 100</span></div>
                    <div className="w-full bg-slate-200 h-3 rounded-full overflow-hidden">
                      <div className="bg-indigo-600 h-full" style={{ width: `${(diagResult.contributionScore/5)*100}%` }}></div>
                    </div>
                    <div className="flex justify-between text-sm font-bold"><span>비판력</span> <span>{(diagResult.criticismScore*20).toFixed(0)} / 100</span></div>
                    <div className="w-full bg-slate-200 h-3 rounded-full overflow-hidden">
                      <div className="bg-pink-600 h-full" style={{ width: `${(diagResult.criticismScore/5)*100}%` }}></div>
                    </div>
                  </div>
                </div>

                <div className="md:col-span-2 space-y-10 text-left">
                  <div className="p-8 border-2 border-dashed border-indigo-200 rounded-xl bg-indigo-50/20">
                    <h5 className="text-2xl font-bold mb-4">🌟 사회초년생 성장 가이드</h5>
                    <div className="text-lg leading-relaxed text-slate-700 space-y-4">
                      <p>• <span className="font-bold underline">주도적 실행:</span> 주어진 업무를 넘어 팀의 전체 그림을 이해하려고 노력하세요.</p>
                      <p>• <span className="font-bold underline">전략적 비판:</span> "안 됩니다" 대신 "이런 대안은 어떨까요?"라는 긍정적 질문을 던지세요.</p>
                      <p>• <span className="font-bold underline">신뢰 구축:</span> 작은 업무라도 정해진 기한보다 일찍 보고하여 리더의 심리적 여유를 만드세요.</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="text-center pt-10 border-t-2 border-slate-100">
                <p className="text-slate-500 text-lg italic mb-10">"최고의 팔로워는 곧 최고의 리더로 성장합니다."</p>
                <div className="flex justify-center items-center gap-8">
                   <div className="flex flex-col items-center">
                     <span className="text-slate-400 text-sm font-bold">Developed by</span>
                     <span className="text-2xl font-header bg-indigo-600 text-white px-6 py-2 rounded-lg">Demian 임정훈</span>
                   </div>
                </div>
              </div>
            </div>

            <div className="flex justify-center pt-10">
              <button 
                onClick={() => window.location.reload()} 
                className="px-16 py-5 bg-slate-900 text-white font-bold text-2xl rounded-xl hover:bg-black transition-all shadow-xl active:scale-95"
              >
                다시 학습하기
              </button>
            </div>
          </div>
        )}
      </main>

      <footer className={`py-16 mt-20 border-t-4 border-slate-900 dark:border-slate-100 ${isDarkMode ? 'bg-slate-950 text-slate-600' : 'bg-slate-50 text-slate-400'}`}>
        <div className="max-w-4xl mx-auto px-6 text-center space-y-10">
          <p className="text-2xl font-header">© 2025 Followership Masterclass. Be the Smart Partner.</p>
          <div className="flex items-center justify-center gap-4">
            <span className="text-sm font-bold uppercase tracking-widest">Crafted by</span>
            <span className="text-4xl font-header px-10 py-4 rounded-xl bg-indigo-600 text-white shadow-2xl border-4 border-slate-900 transition-transform hover:scale-105">Demian 임정훈</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default App;
