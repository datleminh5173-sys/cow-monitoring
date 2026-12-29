/**
 * Hiển thị nhãn dạng "Tiêu đề (chú thích)" với phần trong ngoặc nằm ở dòng riêng.
 * Chuỗi không có ngoặc ở cuối được giữ nguyên.
 */
export default function BreakParen({ text, noteClassName = '' }: { text: string; noteClassName?: string }) {
  const match = text.match(/^(.*\S)\s*(\([^()]*\))$/);
  if (!match) return <>{text}</>;
  return (
    <>
      {match[1]}
      <span className={`block font-normal ${noteClassName}`}>{match[2]}</span>
    </>
  );
}
