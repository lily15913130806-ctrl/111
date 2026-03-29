import { useState, useEffect, useRef } from 'react';
import { Trash2, Printer, CheckSquare, Square, BookOpen, Calendar, Loader2, FileText, X } from 'lucide-react';
import { WrongQuestion } from '../types';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';

export default function HistoryPage() {
  const [questions, setQuestions] = useState<WrongQuestion[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [printing, setPrinting] = useState(false);
  const [viewingQuestion, setViewingQuestion] = useState<WrongQuestion | null>(null);

  useEffect(() => {
    const loadData = () => {
      const data = JSON.parse(localStorage.getItem('wrongQuestions') || '[]');
      setQuestions(data);
      setLoading(false);
    };
    loadData();
    
    // Listen for storage changes in other tabs (optional but good)
    window.addEventListener('storage', loadData);
    return () => window.removeEventListener('storage', loadData);
  }, []);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === questions.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(questions.map((q) => q.id!));
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm('确定要删除这条错题记录吗？')) {
      try {
        const updated = questions.filter(q => q.id !== id);
        localStorage.setItem('wrongQuestions', JSON.stringify(updated));
        setQuestions(updated);
        setSelectedIds(prev => prev.filter(i => i !== id));
      } catch (error) {
        console.error(error);
        alert('删除失败');
      }
    }
  };

  const handlePrint = async () => {
    if (selectedIds.length === 0) return;
    setPrinting(true);
    
    // Create a temporary container for printing
    const printContainer = document.createElement('div');
    printContainer.style.position = 'absolute';
    printContainer.style.left = '-9999px';
    printContainer.style.top = '0';
    printContainer.style.width = '800px'; // A4 width roughly
    printContainer.style.backgroundColor = 'white';
    printContainer.style.padding = '40px';
    document.body.appendChild(printContainer);

    const selectedQuestions = questions.filter((q) => selectedIds.includes(q.id!));
    
    selectedQuestions.forEach((q, index) => {
      const qDiv = document.createElement('div');
      qDiv.style.marginBottom = '40px';
      qDiv.style.borderBottom = '1px dashed #eee';
      qDiv.style.paddingBottom = '20px';
      qDiv.innerHTML = `
        <div style="font-size: 18px; font-weight: bold; margin-bottom: 10px; color: #1a202c;">
          题目 ${index + 1} (知识点: ${q.knowledgePoint})
        </div>
        <div style="font-size: 14px; margin-bottom: 20px; color: #4a5568; line-height: 1.6;">
          <strong>【原题内容】</strong><br/>
          ${q.originalText.replace(/\n/g, '<br/>')}
        </div>
        <div style="margin-top: 20px;">
          <strong style="font-size: 16px; color: #2d3748;">举一反三变式题：</strong>
          ${q.analogousQuestions.map((aq, i) => `
            <div style="margin-top: 15px; padding: 15px; background-color: #f7fafc; border-radius: 8px;">
              <div style="font-weight: bold; margin-bottom: 5px;">变式 ${i + 1}</div>
              <div style="margin-bottom: 10px;">${aq.question.replace(/\n/g, '<br/>')}</div>
              <div style="color: #38a169; font-size: 13px;"><strong>答案：</strong>${aq.answer}</div>
              <div style="color: #d69e2e; font-size: 13px; margin-top: 5px;"><strong>解析：</strong>${aq.analysis}</div>
            </div>
          `).join('')}
        </div>
      `;
      printContainer.appendChild(qDiv);
    });

    try {
      const canvas = await html2canvas(printContainer, { scale: 2 });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const imgProps = pdf.getImageProperties(imgData);
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;
      
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`错题本_${new Date().toLocaleDateString()}.pdf`);
    } catch (error) {
      console.error(error);
      alert('生成 PDF 失败');
    } finally {
      document.body.removeChild(printContainer);
      setPrinting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4">
        <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
        <p className="text-gray-500">正在加载错题本...</p>
      </div>
    );
  }

  if (questions.length === 0) {
    return (
      <div className="text-center py-20 space-y-4">
        <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto">
          <BookOpen className="w-10 h-10 text-gray-300" />
        </div>
        <h3 className="text-xl font-bold text-gray-900">错题本还是空的</h3>
        <p className="text-gray-500">快去识别第一道错题吧！</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-4 flex justify-between items-center sticky top-20 z-10">
        <div className="flex items-center gap-4">
          <button
            onClick={toggleSelectAll}
            className="flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-blue-600 transition-colors"
          >
            {selectedIds.length === questions.length ? (
              <CheckSquare className="w-5 h-5 text-blue-600" />
            ) : (
              <Square className="w-5 h-5" />
            )}
            全选 ({selectedIds.length}/{questions.length})
          </button>
        </div>
        <button
          onClick={handlePrint}
          disabled={selectedIds.length === 0 || printing}
          className="flex items-center gap-2 bg-blue-600 text-white px-6 py-2 rounded-2xl font-semibold hover:bg-blue-700 transition-colors disabled:opacity-50 shadow-lg shadow-blue-100"
        >
          {printing ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Printer className="w-4 h-4" />
          )}
          生成 PDF 打印
        </button>
      </div>

      {/* List */}
      <div className="space-y-4">
        {questions.map((q) => (
          <div
            key={q.id}
            className={`bg-white rounded-3xl shadow-sm border transition-all ${
              selectedIds.includes(q.id!) ? 'border-blue-200 bg-blue-50/30' : 'border-gray-100'
            }`}
          >
            <div className="p-5 flex items-start gap-4">
              <button
                onClick={() => toggleSelect(q.id!)}
                className="mt-1 flex-shrink-0 text-gray-400 hover:text-blue-600 transition-colors"
              >
                {selectedIds.includes(q.id!) ? (
                  <CheckSquare className="w-6 h-6 text-blue-600" />
                ) : (
                  <Square className="w-6 h-6" />
                )}
              </button>
              
              <div className="flex-grow min-w-0" onClick={() => setViewingQuestion(q)}>
                <div className="flex items-center gap-2 mb-2">
                  <span className="bg-blue-100 text-blue-600 text-xs font-bold px-2 py-1 rounded-lg">
                    {q.knowledgePoint}
                  </span>
                  <span className="text-xs text-gray-400 flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    {new Date(q.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <p className="text-gray-900 font-medium line-clamp-2 mb-2 cursor-pointer hover:text-blue-600 transition-colors">
                  {q.originalText}
                </p>
                <div className="flex items-center gap-4 text-xs text-gray-500">
                  <span className="flex items-center gap-1">
                    <FileText className="w-3 h-3" />
                    3 道举一反三
                  </span>
                </div>
              </div>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleDelete(q.id!);
                }}
                className="p-2 text-gray-300 hover:text-red-500 transition-colors"
              >
                <Trash2 className="w-5 h-5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Detail Modal */}
      {viewingQuestion && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-3xl w-full max-w-2xl max-h-[80vh] overflow-y-auto shadow-2xl">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center sticky top-0 bg-white z-10">
              <h3 className="text-xl font-bold text-gray-900">错题详情</h3>
              <button onClick={() => setViewingQuestion(null)} className="p-2 text-gray-400 hover:text-gray-600">
                <X className="w-6 h-6" />
              </button>
            </div>
            <div className="p-6 space-y-8">
              <section className="space-y-3">
                <h4 className="text-sm font-bold text-gray-400 uppercase tracking-wider">原题内容</h4>
                <div className="p-4 bg-gray-50 rounded-2xl text-gray-800 leading-relaxed">
                  {viewingQuestion.originalText}
                </div>
                {viewingQuestion.originalImage && (
                  <img src={viewingQuestion.originalImage} alt="Original" className="max-h-48 rounded-xl border border-gray-100" />
                )}
              </section>

              <section className="space-y-4">
                <h4 className="text-sm font-bold text-gray-400 uppercase tracking-wider">举一反三</h4>
                {viewingQuestion.analogousQuestions.map((aq, idx) => (
                  <div key={idx} className="border border-gray-100 rounded-2xl p-4 space-y-3">
                    <div className="text-xs font-bold text-blue-600">变式 {idx + 1}</div>
                    <div className="text-gray-800">{aq.question}</div>
                    <div className="pt-3 border-t border-gray-50">
                      <p className="text-xs font-bold text-green-600">【答案】</p>
                      <p className="text-sm text-gray-700">{aq.answer}</p>
                    </div>
                    <div className="p-3 bg-yellow-50 rounded-xl text-sm text-yellow-800">
                      <span className="font-bold">解析：</span>{aq.analysis}
                    </div>
                  </div>
                ))}
              </section>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
