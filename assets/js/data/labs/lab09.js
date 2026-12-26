window.LAB_CONTENT = window.LAB_CONTENT || {};
window.LAB_CONTENT["lab09"] = {
    id: "lab09",
    phase: "p08",
    title: "Jenkinsfile declarative",
    level: "Trung cấp",
    minutes: 60,
    goal: "Đọc hiểu và viết pipeline Jenkins, loại pipeline vẫn phổ biến trong ngân hàng, viễn thông và doanh nghiệp lớn tại Việt Nam.",
    steps: [
      {
        t: "Chạy Jenkins bằng Docker",
        d: "Dùng cho mục đích học; production nên tách controller và agent.",
        lang: "bash", file: "terminal",
        code: `docker run -d --name jenkins -p 8081:8080 -v jenkins_home:/var/jenkins_home jenkins/jenkins:lts
docker exec jenkins cat /var/jenkins_home/secrets/initialAdminPassword`
      },
      {
        t: "Jenkinsfile",
        d: "Credentials lưu trong Jenkins, không đặt trong code; bước `input` là cổng duyệt tay.",
        lang: "groovy", file: "Jenkinsfile",
        code: `pipeline {
  agent any
  options { timeout(time: 30, unit: 'MINUTES'); disableConcurrentBuilds() }
  environment {
    IMAGE = "registry.example.com/task-api:\${env.GIT_COMMIT.take(7)}"
  }
  stages {
    stage('Install') { steps { sh 'npm ci' } }
    stage('Quality') {
      parallel {
        stage('Lint') { steps { sh 'npm run lint' } }
        stage('Test') { steps { sh 'npm test -- --reporters=default --reporters=jest-junit' } }
      }
    }
    stage('Build & Push') {
      when { branch 'main' }
      steps {
        withCredentials([usernamePassword(credentialsId: 'registry', usernameVariable: 'U', passwordVariable: 'P')]) {
          sh 'echo $P | docker login registry.example.com -u $U --password-stdin'
          sh 'docker build -t $IMAGE . && docker push $IMAGE'
        }
      }
    }
    stage('Deploy staging') {
      when { branch 'main' }
      steps { sh './scripts/deploy.sh staging $IMAGE' }
    }
    stage('Approve production') {
      when { branch 'main' }
      steps { input message: 'Deploy lên production?', ok: 'Deploy' }
    }
    stage('Deploy production') {
      when { branch 'main' }
      steps { sh './scripts/deploy.sh production $IMAGE' }
    }
  }
  post {
    always { junit allowEmptyResults: true, testResults: 'junit.xml' }
    failure { echo 'Gửi cảnh báo Slack/Teams tại đây' }
  }
}`
      }
    ],
    verify: ["Multibranch pipeline tự phát hiện nhánh mới", "Stage Lint và Test chạy song song"],
    pitfalls: ["Dùng dấu nháy kép trong sh làm Groovy nội suy secret vào log", "Chạy build trên controller thay vì agent", "Bước input nằm trong pipeline có agent any giữ executor suốt lúc chờ duyệt; Lab 12 dùng agent none và directive input ở cấp stage"]
  };
