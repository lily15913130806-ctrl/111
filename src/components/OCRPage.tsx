import React, { useState, useRef } from 'react';
import { Upload, Image as ImageIcon, Loader2, Sparkles, Save, RotateCcw, CheckCircle2 } from 'lucide-react';
import { performOCR, extractKnowledgePoint, generateAnalogousQuestions } from '../services/gemini';
import { AnalogousQuestion, WrongQuestion } from '../types';
import ReactMarkdown from 'react-markdown';

export default function OCRPage() {
  const [image, setImage] = useState<string | null>(null);
  const [ocrText, setOcrText] = useState('');
  const [knowledgePoint, setKnowledgePoint] = useState('');
  const [analogousQuestions, setAnalogousQuestions] = useState<AnalogousQuestion[]>([]);
  const [status, setStatus] = useState<'idle' | 'ocr' | 'kp' | 'generating' | 'saving' | 'done'>('idle');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImage(reader.result as string);
        processImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const processImage = async (base64: string) => {
    setStatus('ocr');
    try {
      const text = await performOCR(base64);
      setOcrText(text);
      
      setStatus('kp');
      const kp = await extractKnowledgePoint(text);
      setKnowledgePoint(kp);
      
      setStatus('idle');
    } catch (error) {
      console.error(error);
      setStatus('idle');
      alert('识别失败，请重试');
    }
  };

  const handleGenerateAnalogous = async () => {
    if (!knowledgePoint || !ocrText) return;
    setStatus('generating');
    try {
      const questions = await generateAnalogousQuestions(knowledgePoint, ocrText);
      setAnalogousQuestions(questions);
      setStatus('idle');
    } catch (error) {
      console.error(error);
      setStatus('idle');
      alert('生成失败，请重试');
    }
  };

  const handleSave = async () => {
    if (!ocrText || !knowledgePoint || analogousQuestions.length === 0) return;
    setStatus('saving');
    try {
      const newQuestion: WrongQuestion = {
        id: Date.now().toString(),
        userId: 'local-user',
        originalText: ocrText,
        originalImage: image || undefined,
        knowledgePoint,
        analogousQuestions,
        createdAt: new Date().toISOString(),
      };

      const existing = JSON.parse(localStorage.getItem('wrongQuestions') || '[]');
      localStorage.setItem('wrongQuestions', JSON.stringify([newQuestion, ...existing]));

      setStatus('done');
      setTimeout(() => {
        reset();
      }, 2000);
    } catch (error) {
      console.error(error);
      setStatus('idle');
      alert('保存失败');
    }
  };

  const reset = () => {
    setImage(null);
    setOcrText('');
    setKnowledgePoint('');
    setAnalogousQuestions([]);
    setStatus('idle');
  };

  return (
    <div className="space-y-6">
      {/* Upload Section */}
      {!image ? (
        <div
          onClick={() => fileInputRef.current?.click()}
          className="border-2 border-dashed border-gray-200 rounded-3xl p-12 flex flex-col items-center justify-center gap-4 bg-white hover:border-blue-400 hover:bg-blue-50 transition-all cursor-pointer group"
        >
          <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform">
            <Upload className="w-8 h-8 text-blue-600" />
          </div>
          <div className="text-center">
            <p className="text-lg font-semibold text-gray-900">点击或拖拽上传错题图片</p>
            <p className="text-sm text-gray-500">支持 JPG, PNG 格式</p>
          </div>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleImageUpload}
            className="hidden"
            accept="image/*"
          />
        </div>
      ) : (
        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-4 border-b border-gray-50 flex justify-between items-center bg-gray-50/50">
            <span className="text-sm font-medium text-gray-500 flex items-center gap-2">
              <ImageIcon className="w-4 h-4" /> 原题图片
            </span>
            <button onClick={reset} className="text-sm text-red-500 hover:text-red-600 flex items-center gap-1">
              <RotateCcw className="w-4 h-4" /> 重新上传
            </button>
          </div>
          <div className="p-4 flex justify-center bg-gray-100">
            <img src={image} alt="Original" className="max-h-64 rounded-lg shadow-sm" />
          </div>
        </div>
      )}

      {/* Recognition Results */}
      {image && (
        <div className="space-y-6">
          <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-6 space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-bold text-gray-900">识别结果</h3>
              {status === 'ocr' && (
                <span className="text-sm text-blue-600 flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" /> OCR 识别中...
                </span>
              )}
            </div>
            <textarea
              value={ocrText}
              onChange={(e) => setOcrText(e.target.value)}
              className="w-full min-h-[150px] p-4 bg-gray-50 rounded-2xl border-none focus:ring-2 focus:ring-blue-500 text-gray-700 leading-relaxed"
              placeholder="识别出的题目内容将显示在这里，您可以手动修改..."
            />

            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <label className="text-sm font-bold text-gray-700">核心知识点</label>
                {status === 'kp' && (
                  <span className="text-sm text-blue-600 flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin" /> 知识点提取中...
                  </span>
                )}
              </div>
              <input
                type="text"
                value={knowledgePoint}
                onChange={(e) => setKnowledgePoint(e.target.value)}
                className="w-full p-4 bg-gray-50 rounded-2xl border-none focus:ring-2 focus:ring-blue-500 text-gray-900 font-medium"
                placeholder="例如：一元二次方程根的判别式"
              />
            </div>

            {analogousQuestions.length === 0 && (
              <button
                onClick={handleGenerateAnalogous}
                disabled={status !== 'idle' || !ocrText || !knowledgePoint}
                className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white py-4 rounded-2xl font-semibold hover:from-blue-700 hover:to-indigo-700 transition-all shadow-lg shadow-blue-100 disabled:opacity-50"
              >
                {status === 'generating' ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    正在智能生成举一反三...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-5 h-5" />
                    生成举一反三
                  </>
                )}
              </button>
            )}
          </div>

          {/* Analogous Questions */}
          {analogousQuestions.length > 0 && (
            <div className="space-y-4">
              <div className="flex justify-between items-center px-2">
                <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-yellow-500" /> 举一反三推荐
                </h3>
                <button
                  onClick={handleGenerateAnalogous}
                  disabled={status === 'generating'}
                  className="text-sm text-blue-600 hover:text-blue-700 font-medium"
                >
                  不满意？重新生成
                </button>
              </div>
              
              <div className="space-y-4">
                {analogousQuestions.map((q, idx) => (
                  <div key={idx} className="bg-white rounded-3xl shadow-sm border border-gray-100 p-6 space-y-4">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="bg-blue-100 text-blue-600 text-xs font-bold px-2 py-1 rounded-lg">变式 {idx + 1}</span>
                    </div>
                    <div className="prose prose-sm max-w-none text-gray-800">
                      <ReactMarkdown>{q.question}</ReactMarkdown>
                    </div>
                    <div className="pt-4 border-t border-gray-50">
                      <p className="text-sm font-bold text-green-600 mb-1">【正确答案】</p>
                      <p className="text-sm text-gray-700">{q.answer}</p>
                    </div>
                    <div className="p-4 bg-yellow-50 rounded-2xl">
                      <p className="text-sm font-bold text-yellow-700 mb-1 flex items-center gap-1">
                        <Sparkles className="w-4 h-4" /> 易错点分析
                      </p>
                      <p className="text-sm text-yellow-800 leading-relaxed">{q.analysis}</p>
                    </div>
                  </div>
                ))}
              </div>

              <button
                onClick={handleSave}
                disabled={status !== 'idle'}
                className="w-full flex items-center justify-center gap-2 bg-green-600 text-white py-4 rounded-2xl font-semibold hover:bg-green-700 transition-all shadow-lg shadow-green-100 disabled:opacity-50"
              >
                {status === 'saving' ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : status === 'done' ? (
                  <>
                    <CheckCircle2 className="w-5 h-5" />
                    已保存到错题本
                  </>
                ) : (
                  <>
                    <Save className="w-5 h-5" />
                    保存整组到错题本
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
