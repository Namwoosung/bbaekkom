# 1. NVIDIA 공식 CUDA 호환 Ubuntu 22.04 베이스 이미지 사용
FROM nvidia/cuda:12.2.2-cudnn8-runtime-ubuntu22.04

WORKDIR /app

# 2. 시스템 패키지, 시간대 설정 및 Python 3.12 설치
ENV TZ=Asia/Seoul
ENV DEBIAN_FRONTEND=noninteractive

RUN apt-get update && apt-get install -y \
    tzdata \
    ffmpeg \
    libgl1 \
    libglib2.0-0 \
    curl \
    && echo "deb [trusted=yes] https://ppa.launchpadcontent.net/deadsnakes/ppa/ubuntu jammy main" > /etc/apt/sources.list.d/deadsnakes.list \
    && apt-get update \
    && apt-get install -y python3.10 python3.10-venv python3.10-dev python3.10-distutils \
    && rm -rf /var/lib/apt/lists/* \
    && ln -snf /usr/share/zoneinfo/$TZ /etc/localtime && echo $TZ > /etc/timezone

# python 명령어를 python3.10으로 기본 맵핑
RUN update-alternatives --install /usr/bin/python python /usr/bin/python3.10 1 \
    && update-alternatives --install /usr/bin/python3 python3 /usr/bin/python3.10 1

# 3. pip 설치 및 최신화
RUN curl -sS https://bootstrap.pypa.io/get-pip.py | python3.10

# 4. PyTorch 설치 (CUDA 환경에 맞춘 wheel 설치)
RUN pip install --no-cache-dir torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cu121

# 5. 무거운 AI 패키지 먼저 복사 및 설치
COPY requirements/dev.txt requirements/dev.txt
RUN pip install --no-cache-dir -r requirements/dev.txt

# 6. 가볍고 자주 변하는 Web/API 패키지 복사 및 설치
COPY requirements/base.txt requirements/base.txt
RUN pip install --no-cache-dir -r requirements/base.txt

# 7. 나머지 소스 코드 전체 복사
COPY . .

# 8. 컨테이너 실행
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]