FROM python:3.10-slim

WORKDIR /app

# 차후 requirements.txt 파일이 생기면 주석을 해제하고 사용
# COPY requirements.txt .
# RUN pip install --no-cache-dir -r requirements.txt
# COPY . .

EXPOSE 8000

# 임시 실행 커맨드 (FastAPI로 앱을 띄울 때 변경)
CMD ["python", "-m", "http.server", "8000"]
