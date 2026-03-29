import { useState } from 'react';
import { BookOpen, Camera, History } from 'lucide-react';
import OCRPage from './components/OCRPage';
import HistoryPage from './components/HistoryPage';
import { motion, AnimatePresence } from 'motion/react';

export default function App() {
  const [activeTab, setActiveTab] = useState<'ocr' | 'history'>('ocr');

  return (
    <div className="min-h-screen bg-gray-50 pb-24 text-gray-900">
      {/* Header */}
      <header className="bg-white border-b border-gray-100 sticky top-0 z-10 px-4 py-4 flex justify-between items-center">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
            <BookOpen className="w-5 h-5 text-white" />
          </div>
          <h1 className="text-xl font-bold">错题打印机</h1>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto p-4">
        <AnimatePresence mode="wait">
          {activeTab === 'ocr' ? (
            <motion.div
              key="ocr"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.2 }}
            >
              <OCRPage />
            </motion.div>
          ) : (
            <motion.div
              key="history"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.2 }}
            >
              <HistoryPage />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 px-6 py-3 flex justify-around items-center shadow-2xl z-20">
        <button
          onClick={() => setActiveTab('ocr')}
          className={`flex flex-col items-center gap-1 transition-colors ${
            activeTab === 'ocr' ? 'text-blue-600' : 'text-gray-400 hover:text-gray-600'
          }`}
        >
          <Camera className="w-6 h-6" />
          <span className="text-xs font-medium">错题识别</span>
        </button>
        <button
          onClick={() => setActiveTab('history')}
          className={`flex flex-col items-center gap-1 transition-colors ${
            activeTab === 'history' ? 'text-blue-600' : 'text-gray-400 hover:text-gray-600'
          }`}
        >
          <History className="w-6 h-6" />
          <span className="text-xs font-medium">错题本</span>
        </button>
      </nav>
    </div>
  );
}
