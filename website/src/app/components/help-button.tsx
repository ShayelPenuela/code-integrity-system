import { useState } from 'react';
import { HelpCircle, X } from 'lucide-react';

interface HelpButtonProps {
  title: string;
  content: string | React.ReactNode;
}

export function HelpButton({ title, content }: HelpButtonProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      {/* Help Button */}
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 bg-[#cc0000] text-[#fffdde] p-4 rounded-full shadow-lg hover:bg-[#dd1111] transition-colors z-40"
        title="Help"
      >
        <HelpCircle size={28} />
      </button>

      {/* Help Modal */}
      {isOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-[#fffdde] rounded-lg max-w-2xl w-full max-h-[80vh] overflow-auto shadow-xl">
            {/* Header */}
            <div className="sticky top-0 bg-[#cc0000] text-[#fffdde] p-6 flex items-center justify-between">
              <h2 className="text-2xl font-bold">{title}</h2>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1 hover:bg-[#dd1111] rounded transition-colors"
              >
                <X size={24} />
              </button>
            </div>

            {/* Content */}
            <div className="p-6 text-[#1a1a1a]">
              {typeof content === 'string' ? (
                <p className="text-lg leading-relaxed">{content}</p>
              ) : (
                content
              )}
            </div>

            {/* Footer */}
            <div className="sticky bottom-0 bg-[#f0edce] p-4 flex justify-end border-t border-[#cc0000]/20">
              <button
                onClick={() => setIsOpen(false)}
                className="px-6 py-2 bg-[#cc0000] text-[#fffdde] rounded-lg hover:bg-[#dd1111] transition-colors font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
