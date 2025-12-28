const { useState, useEffect, useRef, useCallback } = React;

const STORAGE_KEY = 'trilha_aprendizado';
const THEME_KEY = 'trilha_aprendizado_theme';

const loadingTips = [
  "Mapeando sua aventura de aprendizado...",
  "Encontrando os melhores recursos para você...",
  "Construindo seu caminho para a maestria...",
  "Selecionando conhecimento especialmente para você...",
  "Quase lá, ótima escolha, aliás!",
  "Conectando os pontos da sabedoria...",
  "Seu eu do futuro vai agradecer..."
];

const suggestedTopics = [
  { emoji: "🏛️", text: "Civilizações Antigas" },
  { emoji: "🌌", text: "Origem do Universo" },
  { emoji: "🧬", text: "Origens do Ser Humano" },
  { emoji: "⚔️", text: "Evolucionismo vs Criacionismo" },
  { emoji: "✊", text: "Revoluções" },
  { emoji: "💣", text: "Grandes Guerras" },
  { emoji: "🚀", text: "Avanços Tecnológicos da Humanidade" },
  { emoji: "🤖", text: "Inteligência Artificial" }
];

const resourceIcons = {
  video: "🎥",
  article: "📝",
  course: "💻",
  book: "📚",
  interactive: "🎮",
  tutorial: "📖"
};

const difficultyColors = {
  iniciante: { bg: "bg-emerald-500/20", text: "text-emerald-400", border: "border-emerald-500/30" },
  intermediario: { bg: "bg-amber-500/20", text: "text-amber-400", border: "border-amber-500/30" },
  avancado: { bg: "bg-rose-500/20", text: "text-rose-400", border: "border-rose-500/30" }
};

function App() {
  const [topic, setTopic] = useState('');
  const [experience, setExperience] = useState('iniciante');
  const [depth, setDepth] = useState('padrao');
  const [resourceType, setResourceType] = useState('todos');
  const [pathway, setPathway] = useState(null);
  const [loading, setLoading] = useState(false);
  const [loadingTip, setLoadingTip] = useState(0);
  const [selectedNode, setSelectedNode] = useState(null);
  const [completedStages, setCompletedStages] = useState({});
  const [savedPathways, setSavedPathways] = useState([]);
  const [showSidebar, setShowSidebar] = useState(false);
  const [darkMode, setDarkMode] = useState(true);
  const [viewScale, setViewScale] = useState(1);
  const [viewOffset, setViewOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [error, setError] = useState(null);
  const [animatedNodes, setAnimatedNodes] = useState([]);
  const [easterEgg, setEasterEgg] = useState(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      setSavedPathways(JSON.parse(saved));
    }
    const theme = localStorage.getItem(THEME_KEY);
    if (theme) {
      setDarkMode(theme === 'dark');
    }
  }, []);

  useEffect(() => {
    document.body.className = darkMode ? 'dark' : 'light';
    localStorage.setItem(THEME_KEY, darkMode ? 'dark' : 'light');
  }, [darkMode]);

  useEffect(() => {
    if (loading) {
      const interval = setInterval(() => {
        setLoadingTip(prev => (prev + 1) % loadingTips.length);
      }, 2500);
      return () => clearInterval(interval);
    }
  }, [loading]);

  useEffect(() => {
    if (pathway && pathway.stages) {
      setAnimatedNodes([]);
      pathway.stages.forEach((_, index) => {
        setTimeout(() => {
          setAnimatedNodes(prev => [...prev, index]);
        }, index * 200);
      });
    }
  }, [pathway]);

  const generatePathway = async () => {
    if (!navigator.onLine) {
        setError('Você está offline. Conecte-se para gerar novas trilhas via IA.');
        return;
    }
    if (!topic.trim()) return;
    
    const lowerTopic = topic.toLowerCase().trim();
    if (lowerTopic === 'tudo' || lowerTopic === 'a vida, o universo e tudo mais' || lowerTopic === 'a vida o universo e tudo mais') {
      setEasterEgg("A resposta é 42! 🌌 Mas já que você quer saber sobre tudo, que tal começarmos com filosofia?");
      setTimeout(() => {
        setTopic('Filosofia da Vida');
        setEasterEgg(null);
      }, 4000);
      return;
    }

    setLoading(true);
    setError(null);
    setPathway(null);
    setEasterEgg(null);

    const stageCount = depth === 'rapido' ? '2-4' : depth === 'profundo' ? '6-10' : '5-6';
    const resourceFilter = resourceType === 'gratuitos' ? 'Foque apenas em recursos gratuitos.' : 
                           resourceType === 'pagos' ? 'Inclua cursos premium e recursos pagos.' : 
                           'Mix de recursos gratuitos e pagos.';

    const experienceText = experience === 'iniciante' ? 'iniciante (não tem conhecimento prévio)' :
                           experience === 'intermediario' ? 'intermediário (tem algum conhecimento)' :
                           'avançado (já tem bom conhecimento)';

    const prompt = `Crie uma trilha de aprendizado detalhada para: "${topic}"

Nível de experiência do usuário: ${experienceText}
Profundidade desejada: ${stageCount} etapas
Preferência de recursos: ${resourceFilter}

IMPORTANTE: Todo o conteúdo DEVE estar em português do Brasil.

Retorne um objeto JSON com esta estrutura exata:
{
  "title": "Aprendendo ${topic}",
  "description": "Uma breve descrição inspiradora",
  "totalTime": "Tempo total estimado",
  "stages": [
    {
      "id": 1,
      "title": "Título da etapa",
      "summary": "Resumo da etapa",
      "timeEstimate": "X horas",
      "difficulty": "iniciante|intermediario|avancado",
      "concepts": ["conceito1", "conceito2"],
      "resources": [
        {
          "title": "Nome do recurso",
          "type": "video|article|course|book|interactive|tutorial",
          "url": "https://example.com",
          "platform": "YouTube|Wikipedia|etc",
          "free": true
        }
      ],
      "milestone": "Marco de conclusão"
    }
  ],
  "branches": []
}`;

    try {
      const response = await fetch(`https://text.pollinations.ai/openai`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'openai',
          messages: [
            { role: 'system', content: 'Você é um designer de currículos. Retorne APENAS JSON válido em português do Brasil.' },
            { role: 'user', content: prompt }
          ]
        })
      });

      const data = await response.json();
      let content = data.choices[0].message.content;
      content = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      
      const parsedPathway = JSON.parse(content);
      setPathway(parsedPathway);
      setCompletedStages({});
      
      const newSaved = [
        { topic, pathway: parsedPathway, date: new Date().toISOString(), completed: {} },
        ...savedPathways.slice(0, 9)
      ];
      setSavedPathways(newSaved);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(newSaved));
      
    } catch (err) {
      setError('Ops! Falha na conexão com a inteligência artificial. Tente novamente! 🛰️');
    } finally {
      setLoading(false);
    }
  };

  const toggleStageComplete = (stageId) => {
    const newCompleted = { ...completedStages, [stageId]: !completedStages[stageId] };
    setCompletedStages(newCompleted);
    
    if (savedPathways.length > 0) {
      const updated = [...savedPathways];
      updated[0].completed = newCompleted;
      setSavedPathways(updated);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    }
  };

  const getProgressPercent = () => {
    if (!pathway || !pathway.stages) return 0;
    const completed = Object.values(completedStages).filter(Boolean).length;
    return Math.round((completed / pathway.stages.length) * 100);
  };

  const loadSavedPathway = (saved) => {
    setTopic(saved.topic);
    setPathway(saved.pathway);
    setCompletedStages(saved.completed || {});
    setShowSidebar(false);
  };

  const exportPathway = () => {
    if (!pathway) return;
    const dataStr = JSON.stringify({ topic, pathway, completedStages }, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `trilha-${topic.replace(/\s+/g, '-')}.json`;
    link.click();
  };

  const handleCanvasMouseDown = (e) => {
    if (e.target === canvasRef.current) {
      setIsDragging(true);
      setDragStart({ x: e.clientX - viewOffset.x, y: e.clientY - viewOffset.y });
    }
  };

  const handleCanvasMouseMove = (e) => {
    if (isDragging) {
      setViewOffset({
        x: e.clientX - dragStart.x,
        y: e.clientY - dragStart.y
      });
    }
  };

  const handleCanvasMouseUp = () => {
    setIsDragging(false);
  };

  const handleWheel = (e) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? 0.9 : 1.1;
    setViewScale(prev => Math.min(Math.max(prev * delta, 0.5), 2));
  };

  const bgClass = darkMode ? 'bg-slate-950' : 'bg-slate-50';
  const textClass = darkMode ? 'text-white' : 'text-slate-900';
  const cardClass = darkMode ? 'bg-slate-900/90 border-slate-700/50' : 'bg-white/95 border-slate-200';
  const inputClass = darkMode ? 'bg-slate-800/60 border-slate-600/50 text-white placeholder-slate-400' : 'bg-white border-slate-300 text-slate-900 placeholder-slate-500';

  return React.createElement('div', { 
    className: `min-h-screen ${bgClass} ${textClass} transition-colors duration-300`
  },
    React.createElement('header', { className: 'relative overflow-hidden' },
      React.createElement('div', { className: 'absolute inset-0 bg-gradient-to-br from-violet-900/40 via-indigo-900/30 to-blue-900/20' }),
      React.createElement('div', { className: 'relative max-w-6xl mx-auto px-4 py-8 md:py-12' },
        React.createElement('div', { className: 'flex items-center justify-between mb-4' },
          React.createElement('h1', { className: 'text-3xl md:text-5xl font-extrabold tracking-tight gradient-text' }, '🧠 Trilha de Aprendizado'),
          React.createElement('button', {
            onClick: () => setDarkMode(!darkMode),
            className: `p-3 rounded-xl ${cardClass} border backdrop-blur-sm transition-all hover:scale-110`
          }, darkMode ? '☀️' : '🌙')
        ),
        React.createElement('p', { className: `text-lg md:text-xl ${darkMode ? 'text-slate-300' : 'text-slate-600'}` }, 'Da curiosidade ao conhecimento em um clique ✨')
      )
    ),

    React.createElement('main', { className: 'max-w-6xl mx-auto px-4 pb-12' },
      React.createElement('div', { className: `${cardClass} border rounded-3xl p-6 md:p-8 backdrop-blur-sm mb-8 shadow-xl` },
        React.createElement('div', { className: 'mb-6' },
          React.createElement('input', {
            type: 'text',
            value: topic,
            onChange: (e) => setTopic(e.target.value),
            onKeyPress: (e) => e.key === 'Enter' && generatePathway(),
            placeholder: "O que você quer aprender?",
            className: `w-full px-6 py-4 text-lg rounded-2xl ${inputClass} border-2 focus:ring-2 focus:ring-violet-500/50`
          })
        ),
        
        React.createElement('div', { className: 'flex flex-wrap gap-2 mb-6' },
          suggestedTopics.map(t => 
            React.createElement('button', {
              key: t.text,
              onClick: () => setTopic(t.text),
              className: `px-4 py-2 text-sm rounded-xl ${darkMode ? 'bg-slate-800/70 hover:bg-violet-900/40 text-slate-200 border border-slate-700/50' : 'bg-slate-100 hover:bg-violet-100 text-slate-700 border border-slate-200'} transition-all`
            }, `${t.emoji} ${t.text}`)
          )
        ),

        React.createElement('div', { className: 'grid grid-cols-1 md:grid-cols-3 gap-4 mb-6' },
          React.createElement('div', null,
            React.createElement('label', { className: 'text-sm mb-2 block' }, 'Nível'),
            React.createElement('div', { className: 'flex gap-2' },
              [['iniciante', 'Iniciante'], ['intermediario', 'Intermediário'], ['avancado', 'Avançado']].map(([level, label]) =>
                React.createElement('button', {
                  key: level,
                  onClick: () => setExperience(level),
                  className: `flex-1 py-2 text-xs rounded-xl border-2 transition-all ${experience === level ? 'bg-violet-600 border-violet-500 text-white' : 'bg-slate-800/50 border-slate-700 text-slate-400'}`
                }, label)
              )
            )
          ),
          React.createElement('div', null,
            React.createElement('label', { className: 'text-sm mb-2 block' }, 'Etapas'),
            React.createElement('div', { className: 'flex gap-2' },
              [['rapido', '2-4'], ['padrao', '5-6'], ['profundo', '6-10']].map(([d, label]) =>
                React.createElement('button', {
                  key: d,
                  onClick: () => setDepth(d),
                  className: `flex-1 py-2 text-xs rounded-xl border-2 transition-all ${depth === d ? 'bg-violet-600 border-violet-500 text-white' : 'bg-slate-800/50 border-slate-700 text-slate-400'}`
                }, label)
              )
            )
          ),
          React.createElement('div', null,
            React.createElement('label', { className: 'text-sm mb-2 block' }, 'Recursos'),
            React.createElement('div', { className: 'flex gap-2' },
              [['todos', 'Todos'], ['gratuitos', 'Grátis'], ['pagos', 'Pagos']].map(([r, label]) =>
                React.createElement('button', {
                  key: r,
                  onClick: () => setResourceType(r),
                  className: `flex-1 py-2 text-xs rounded-xl border-2 transition-all ${resourceType === r ? 'bg-violet-600 border-violet-500 text-white' : 'bg-slate-800/50 border-slate-700 text-slate-400'}`
                }, label)
              )
            )
          )
        ),

        React.createElement('button', {
          onClick: generatePathway,
          disabled: loading || !topic.trim(),
          className: `w-full py-4 rounded-2xl font-bold text-lg transition-all ${loading || !topic.trim() ? 'bg-slate-700 text-slate-400 cursor-not-allowed' : 'bg-gradient-to-r from-violet-600 to-blue-600 text-white shadow-xl hover:scale-[1.02]'}`
        }, loading ? 'Gerando...' : 'Gerar Minha Trilha ✨'),

        error && React.createElement('div', { className: 'mt-4 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-400' }, error)
      ),

      loading && React.createElement('div', { className: `${cardClass} border rounded-3xl p-12 text-center shadow-xl` },
        React.createElement('div', { className: 'relative w-28 h-28 mx-auto mb-6' },
          React.createElement('div', { className: 'absolute inset-0 rounded-full bg-violet-500 animate-spin opacity-30' }),
          React.createElement('div', { className: 'absolute inset-3 rounded-full flex items-center justify-center text-5xl brain-float' }, '🧠')
        ),
        React.createElement('p', { className: 'text-xl' }, loadingTips[loadingTip])
      ),

      pathway && React.createElement('div', { className: 'grid grid-cols-1 lg:grid-cols-4 gap-6' },
        React.createElement('div', { className: 'lg:col-span-3' },
          React.createElement('div', { className: `${cardClass} border rounded-3xl overflow-hidden shadow-xl` },
            React.createElement('div', { className: 'px-6 py-4 border-b border-slate-700/50 flex items-center justify-between' },
              React.createElement('div', null,
                React.createElement('h2', { className: 'text-xl font-bold' }, pathway.title),
                React.createElement('p', { className: 'text-sm text-slate-400' }, `${pathway.stages.length} etapas · ${pathway.totalTime}`)
              ),
              React.createElement('div', { className: 'flex gap-2' },
                React.createElement('button', { onClick: () => setViewScale(s => Math.min(s + 0.2, 2)), className: 'p-2 rounded-xl bg-slate-800' }, '🔍+'),
                React.createElement('button', { onClick: () => setViewScale(1), className: 'p-2 rounded-xl bg-slate-800' }, '↺')
              )
            ),
            
            React.createElement('div', {
              ref: canvasRef,
              className: 'relative h-[500px] md:h-[600px] overflow-hidden cursor-grab active:cursor-grabbing',
              onMouseDown: handleCanvasMouseDown,
              onMouseMove: handleCanvasMouseMove,
              onMouseUp: handleCanvasMouseUp,
              onWheel: handleWheel
            },
              React.createElement('div', {
                className: 'absolute inset-0 flex flex-col items-center py-8',
                style: { transform: `scale(${viewScale}) translate(${viewOffset.x / viewScale}px, ${viewOffset.y / viewScale}px)`, transformOrigin: 'center top' }
              },
                pathway.stages.map((stage, index) => {
                  const isCompleted = completedStages[stage.id];
                  return React.createElement('div', { key: stage.id, className: 'relative' },
                    index > 0 && React.createElement('div', { className: 'absolute left-1/2 -translate-x-1/2 -top-8 w-1.5 h-8 bg-violet-500/30' }),
                    React.createElement('button', {
                      onClick: () => setSelectedNode(stage),
                      className: `relative w-72 p-5 rounded-2xl border-2 transition-all ${isCompleted ? 'bg-emerald-900/40 border-emerald-500' : 'bg-slate-800 border-slate-600 hover:border-violet-500'} mb-8 shadow-lg`
                    },
                      React.createElement('div', { className: 'absolute -top-3 -left-3 w-8 h-8 rounded-full bg-violet-500 flex items-center justify-center text-xs' }, isCompleted ? '✓' : stage.id),
                      React.createElement('div', { className: 'text-left' },
                        React.createElement('h3', { className: 'font-bold mb-2 truncate' }, stage.title),
                        React.createElement('p', { className: 'text-xs text-slate-400 line-clamp-2' }, stage.summary)
                      )
                    )
                  );
                })
              )
            )
          )
        ),

        React.createElement('div', { className: 'lg:col-span-1 space-y-4' },
          React.createElement('div', { className: `${cardClass} border rounded-2xl p-5 shadow-lg` },
            React.createElement('h3', { className: 'font-bold mb-4' }, '📊 Progresso'),
            React.createElement('div', { className: 'h-3 rounded-full bg-slate-700 mb-3' },
              React.createElement('div', { className: 'h-full bg-emerald-500 transition-all', style: { width: `${getProgressPercent()}%` } })
            ),
            React.createElement('p', { className: 'text-2xl font-bold text-center' }, `${getProgressPercent()}%`)
          ),
          React.createElement('button', {
            onClick: exportPathway,
            className: 'w-full py-3 rounded-xl bg-slate-800 border border-slate-700 hover:bg-slate-700'
          }, '💾 Exportar JSON')
        )
      ),

      selectedNode && React.createElement('div', {
        className: 'fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm',
        onClick: () => setSelectedNode(null)
      },
        React.createElement('div', {
          className: `max-w-xl w-full max-h-[80vh] overflow-y-auto ${darkMode ? 'bg-slate-900' : 'bg-white'} rounded-3xl p-6 shadow-2xl border border-slate-700`,
          onClick: e => e.stopPropagation()
        },
          React.createElement('h2', { className: 'text-2xl font-bold mb-4' }, selectedNode.title),
          React.createElement('p', { className: 'mb-6 text-slate-300' }, selectedNode.summary),
          
          React.createElement('div', { className: 'space-y-3' },
            selectedNode.resources?.map((res, i) => 
              React.createElement('a', {
                key: i,
                href: res.url,
                target: '_blank',
                className: 'block p-4 rounded-xl bg-slate-800 border border-slate-700 hover:border-violet-500'
              },
                React.createElement('p', { className: 'font-bold' }, res.title),
                React.createElement('span', { className: 'text-xs text-slate-500' }, res.platform)
              )
            )
          ),
          
          React.createElement('button', {
            onClick: () => { toggleStageComplete(selectedNode.id); setSelectedNode(null); },
            className: 'w-full mt-6 py-4 rounded-xl bg-emerald-600 font-bold'
          }, completedStages[selectedNode.id] ? 'Concluído' : 'Marcar Conclusão')
        )
      )
    )
  );
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(React.createElement(App));