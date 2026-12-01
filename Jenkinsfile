// RAG Studio web UI: CI for K3s dev. Copy this file to the ROOT of ragstudio-web-ui as "Jenkinsfile" (branch develop).
//
// push to develop -> gitleaks (secrets in code) -> Trivy dependency scan -> build image -> Trivy image scan
//                 -> push to Docker Hub -> write the new tag into RAG-Arcgo-Dev-web-ui/envs/dev/ragstudio-web.yaml
//                 -> Argo CD (in K3s) deploys it. Jenkins never connects to the cluster: no kubeconfig, no open port.
//
// Security gates (a finding stops the build and nothing is pushed or deployed):
//   dependencies (package-lock.json, ...): any HIGH or CRITICAL CVE, also when no fix exists yet  -> "Docker build BLOCKED"
//   image (OS packages + libraries):       a CRITICAL CVE that has a fix                         -> "Image push BLOCKED"
// Every result goes to Telegram: the CVE list when blocked, a short message on success or on any other failure.
//
// Jenkins credentials (create them inside the job's folder, not globally):
//   dockerhub          Username with password   Docker Hub user + access token (Read & Write) for idkisme
//   github-webui-read  Username with password   fine-grained token, owner 14th-Generation-Advanced-Course,
//                                               ragstudio-web-ui Contents: Read (used by the job's SCM checkout)
//   github-ragstudio   Username with password   fine-grained token, owner RITHxDTT,
//                                               RAG-Arcgo-Dev-web-ui Contents: Read and write (tag commits)
//   (a fine-grained token covers ONE owner only, so the org repo and the personal repo need one each)
//   telegram-bot-token Secret text              token from @BotFather
//   telegram-chat-id   Secret text              the team group's chat id (e.g. -1001234567890)
// The agent needs docker (with buildx), git and curl. The scanners run as containers.
//
// Loop protection: the tag commit goes to RAG-Arcgo-Dev-web-ui (GitOps repo), which has no webhook to this job.

import groovy.transform.Field

// Trivy prints one line per finding: CVE|SEVERITY|PACKAGE|INSTALLED|FIX
@Field String TRIVY_TEMPLATE ='''{{- range . }}{{- range .Vulnerabilities }}{{ .VulnerabilityID }}|{{ .Severity }}|{{ .PkgName }}|{{ .InstalledVersion }}|{{ .FixedVersion }}
{{ end }}{{- end }}'''

// Sends reports/<file> to the team chat. A Telegram problem never fails the build.
def telegram(String file) {
  withCredentials([string(credentialsId: 'telegram-bot-token', variable: 'TG_TOKEN'),
                   string(credentialsId: 'telegram-chat-id', variable: 'TG_CHAT')]) {
    sh """
      set +x
      THREAD=""
      [ -n "\$TG_THREAD" ] && THREAD="--data-urlencode message_thread_id=\$TG_THREAD"
      RESP=\$(curl -sS -X POST "https://api.telegram.org/bot\$TG_TOKEN/sendMessage" \
        --data-urlencode "chat_id=\$TG_CHAT" \$THREAD --data-urlencode "text@reports/${file}" \
        --data-urlencode "disable_web_page_preview=true" 2>&1) || true
      # only Telegram's ok flag and error text are printed (never the token or the chat id)
      echo "telegram: \$(echo "\$RESP" | grep -o '"ok":[a-z]*') \$(echo "\$RESP" | grep -o '"description":"[^"]*"')"
    """
  }
}

// Runs one Trivy scan. Returns the number of blocking findings and writes reports/<name>.txt (full table),
// reports/<name>.lst (one finding per line) and, when something blocks, reports/telegram.txt.
def trivyGate(String name, String scanArgs, String severity, String blockedLine) {
  writeFile file: 'reports/trivy.tpl', text: TRIVY_TEMPLATE
  sh """
    docker run --rm -v "\$WORKSPACE:/src:ro" -v "\$WORKSPACE/reports:/out" -v /var/run/docker.sock:/var/run/docker.sock \
      -v rag-trivy-cache:/root/.cache/trivy \$TRIVY ${scanArgs} --scanners vuln --severity ${severity} --no-progress \
      --format template --template @/out/trivy.tpl -o /out/${name}.raw
    docker run --rm -v "\$WORKSPACE:/src:ro" -v "\$WORKSPACE/reports:/out" -v /var/run/docker.sock:/var/run/docker.sock \
      -v rag-trivy-cache:/root/.cache/trivy \$TRIVY ${scanArgs} --scanners vuln --severity ${severity} --no-progress \
      --format table -o /out/${name}.txt
    cat reports/${name}.txt
    # CRITICAL first, then HIGH, each finding once
    { grep '|CRITICAL|' reports/${name}.raw; grep -v '|CRITICAL|' reports/${name}.raw; } | grep -v '^\$' | awk '!seen[\$0]++' > reports/${name}.lst || true
  """
  def count = sh(script: "wc -l < reports/${name}.lst", returnStdout: true).trim() as int
  if (count > 0) {
    sh """
      {
        printf '🔒 Trivy: ragstudio-web-ui (develop) build #%s, commit %s\\n%s HIGH/CRITICAL finding(s)\\n\\n' "\$BUILD_NUMBER" "\$GIT_SHORT" "${count}"
        head -n 10 reports/${name}.lst | awk -F'|' '{ fix = (\$5 == "") ? "no fix yet" : \$5;
          printf "• %s [%s]\\n  Package: %s\\n  Installed: %s\\n  Fix: %s\\n\\n", \$1, \$2, \$3, \$4, fix }'
        if [ ${count} -gt 10 ]; then printf '...and %s more vulnerabilities.\\n\\n' "\$((${count} - 10))"; fi
        printf '❌ ${blockedLine}\\nFix the vulnerable dependencies and push again.\\nReport: %sartifact/reports/${name}.txt\\n' "\$BUILD_URL"
      } > reports/telegram.txt
    """
  }
  return count
}

pipeline {
  agent any

  options {
    timestamps()
    disableConcurrentBuilds()
    buildDiscarder(logRotator(numToKeepStr: '20'))
    timeout(time: 40, unit: 'MINUTES')
  }

  // GitHub webhook (push to develop) -> https://jenkins-hook.ragstudio-kshrd.site/github-webhook/ (Cloudflare tunnel,
  // only that path is public). Needs the "GitHub" plugin. Every push starts one build of the pushed commit.
  triggers { githubPush() }

  parameters {
    booleanParam(name: 'PUBLISH', defaultValue: true, description: 'Write the new tag to the GitOps repo so Argo CD deploys it')
  }

  environment {
    IMAGE       = 'idkisme/dev-rag-front'
    PLATFORM    = 'linux/amd64'
    DEPLOY_REPO = 'github.com/RITHxDTT/RAG-Arcgo-Dev-web-ui.git'
    DEPLOY_FILE = 'envs/dev/ragstudio-web.yaml'
    GITLEAKS    = 'zricethezav/gitleaks:latest'   // pin once the first runs are stable
    TRIVY       = 'aquasec/trivy:latest'
    // Telegram: bot @rag_craft_detection_bot in "Chatting Group RAG Craft", topic "bot-detection".
    // TG_THREAD = that topic's message_thread_id (not a secret); empty = the group's General chat.
    TG_THREAD   = '80'
  }

  stages {

    stage('Prepare') {
      steps {
        script {
          env.LAST_STAGE = env.STAGE_NAME
          env.GIT_SHORT = sh(script: 'git rev-parse --short=8 HEAD', returnStdout: true).trim()
          env.IMAGE_TAG = "dev-${env.BUILD_NUMBER}-${env.GIT_SHORT}"
          currentBuild.description = env.IMAGE_TAG
          sh 'rm -rf reports && mkdir -p reports'
          echo "Image: ${env.IMAGE}:${env.IMAGE_TAG}"
        }
      }
    }

    stage('Secret scan (gitleaks)') {
      steps {
        script { env.LAST_STAGE = env.STAGE_NAME }
        sh '''
          rc=0
          docker run --rm -v "$WORKSPACE:/repo:ro" $GITLEAKS dir /repo --redact --no-banner > reports/gitleaks.txt 2>&1 || rc=$?
          cat reports/gitleaks.txt
          exit $rc
        '''
      }
    }

    stage('Dependency scan (Trivy)') {
      steps {
        script {
          env.LAST_STAGE = env.STAGE_NAME
          def found = trivyGate('trivy-deps', 'fs /src', 'HIGH,CRITICAL', 'Docker build BLOCKED.')
          if (found > 0) {
            env.BLOCKED = 'true'
            telegram('telegram.txt')
            error("Trivy: ${found} HIGH/CRITICAL dependency vulnerabilities, build blocked")
          }
        }
      }
    }

    stage('Build image') {
      steps {
        script { env.LAST_STAGE = env.STAGE_NAME }
        // No build args yet: the web UI only talks to Keycloak, configured at runtime (AUTH_* env from the Helm chart
        // and Secret ragstudio-web-secrets). When it calls the backend from the browser, add
        // --build-arg NEXT_PUBLIC_API_URL=https://api.ragstudio-kshrd.site here (NEXT_PUBLIC_* is compiled in at build time).
        sh 'docker buildx build --platform $PLATFORM -t $IMAGE:$IMAGE_TAG --load .'
      }
    }

    stage('Image scan (Trivy)') {
      steps {
        script {
          env.LAST_STAGE = env.STAGE_NAME
          def found = trivyGate('trivy-image', "image --ignore-unfixed ${env.IMAGE}:${env.IMAGE_TAG}", 'CRITICAL',
                                'Image push BLOCKED (CRITICAL CVE in the image).')
          if (found > 0) {
            env.BLOCKED = 'true'
            telegram('telegram.txt')
            error("Trivy: ${found} CRITICAL image vulnerabilities, push blocked")
          }
        }
      }
    }

    stage('Push image') {
      steps {
        script { env.LAST_STAGE = env.STAGE_NAME }
        withCredentials([usernamePassword(credentialsId: 'dockerhub', usernameVariable: 'DH_USER', passwordVariable: 'DH_PASS')]) {
          sh 'echo "$DH_PASS" | docker login -u "$DH_USER" --password-stdin'
        }
        sh 'docker push $IMAGE:$IMAGE_TAG'
      }
    }

    stage('Publish tag (GitOps)') {
      when { expression { params.PUBLISH } }
      steps {
        script { env.LAST_STAGE = env.STAGE_NAME }
        // The token reaches git through a credential helper that reads environment variables,
        // so it never appears on a command line, in the log or on disk.
        withCredentials([usernamePassword(credentialsId: 'github-ragstudio', usernameVariable: 'GH_USER', passwordVariable: 'GH_TOKEN')]) {
          sh '''
            rm -rf deploy-repo
            H='credential.helper=!f() { echo username=$GH_USER; echo password=$GH_TOKEN; }; f'
            git -c "$H" clone --depth 1 --branch master "https://$DEPLOY_REPO" deploy-repo
            cd deploy-repo
            printf '%s\\n' \
              '# K3s dev: image of the web UI. WRITTEN BY JENKINS after every build of ragstudio-web-ui (develop).' \
              '# Do not edit by hand, except to roll back (git revert the "ci:" commit instead).' \
              'image:' \
              "  repository: $IMAGE" \
              "  tag: \\"$IMAGE_TAG\\"" > $DEPLOY_FILE
            git config user.name "jenkins-ci"
            git config user.email "jenkins-ci@users.noreply.github.com"
            git add $DEPLOY_FILE
            git commit -m "ci: ragstudio-web dev $IMAGE_TAG" || { echo "tag unchanged"; exit 0; }
            git -c "$H" push origin HEAD:master
          '''
        }
        // Argo CD notices the commit within about 3 minutes and rolls the new image out.
      }
    }
  }

  post {
    success {
      sh '''
        printf '✅ ragstudio-web-ui (develop) build #%s passed\\nCommit: %s\\nTrivy: no HIGH/CRITICAL dependency CVEs\\nImage: %s:%s\\n%s\\n' \
          "$BUILD_NUMBER" "$GIT_SHORT" "$IMAGE" "$IMAGE_TAG" \
          "$( [ "$PUBLISH" = "true" ] && echo 'Argo CD deploys it to K3s dev within ~3 min.' || echo 'Not published (PUBLISH off).' )" \
          > reports/telegram.txt
      '''
      script { telegram('telegram.txt') }
    }
    failure {
      script {
        // A Trivy block already sent its own CVE message.
        if (env.BLOCKED != 'true') {
          sh 'mkdir -p reports'
          writeFile file: 'reports/telegram.txt',
                    text: "❌ ragstudio-web-ui (develop) build #${env.BUILD_NUMBER} FAILED at stage: ${env.LAST_STAGE}\n" +
                          "Commit: ${env.GIT_SHORT ?: '-'}\nNothing was pushed or deployed.\nLog: ${env.BUILD_URL}console\n"
          telegram('telegram.txt')
        }
      }
    }
    always {
      archiveArtifacts artifacts: 'reports/**', allowEmptyArchive: true
      sh 'docker logout || true; docker image rm $IMAGE:$IMAGE_TAG 2>/dev/null || true; rm -rf deploy-repo'
    }
  }
}
