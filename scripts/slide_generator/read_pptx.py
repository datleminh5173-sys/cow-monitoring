from pptx import Presentation
import sys

def extract_text(pptx_path):
    try:
        prs = Presentation(pptx_path)
        for i, slide in enumerate(prs.slides):
            print(f"Slide {i+1}:")
            for shape in slide.shapes:
                if hasattr(shape, "text"):
                    print(shape.text)
            print("-" * 40)
    except Exception as e:
        print(f"Error reading {pptx_path}: {e}")

if __name__ == '__main__':
    extract_text(sys.argv[1])
