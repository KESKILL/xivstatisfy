// Démarre Node.js dans l'appli Android, avec le même serveur que sur PC
#include <jni.h>
#include <android/log.h>
#include <cstdlib>
#include <cstring>
#include <string>
#include <thread>
#include <unistd.h>
#include <vector>
#include "node.h"

// Ce que le serveur écrit va dans le journal d'Android
static void journal() {
  int p[2]; if (pipe(p)) return;
  setvbuf(stdout, nullptr, _IOLBF, 0); setvbuf(stderr, nullptr, _IONBF, 0); dup2(p[1], 1); dup2(p[1], 2);
  std::thread([r = p[0]] { char b[1024]; ssize_t n; while ((n = read(r, b, sizeof b - 1)) > 0) { b[n] = 0; __android_log_write(ANDROID_LOG_INFO, "XIVStatisfy", b); } }).detach();
}

extern "C" JNIEXPORT jint JNICALL Java_fr_xivstatisfy_Serveur_demarrer(JNIEnv* env, jclass, jobjectArray reglages, jobjectArray args) {
  journal();
  for (int i = 0; i < env->GetArrayLength(reglages); i++) {
    auto s = (jstring) env->GetObjectArrayElement(reglages, i); const char* c = env->GetStringUTFChars(s, nullptr);
    if (const char* e = strchr(c, '=')) setenv(std::string(c, e - c).c_str(), e + 1, 1);
    env->ReleaseStringUTFChars(s, c);
  }
  // Node attend ses arguments les uns derrière les autres en mémoire
  int n = env->GetArrayLength(args); std::string tout; std::vector<size_t> ou;
  for (int i = 0; i < n; i++) {
    auto s = (jstring) env->GetObjectArrayElement(args, i); const char* c = env->GetStringUTFChars(s, nullptr);
    ou.push_back(tout.size()); tout.append(c).push_back('\0'); env->ReleaseStringUTFChars(s, c);
  }
  std::vector<char*> argv; for (size_t o : ou) argv.push_back(&tout[o]); argv.push_back(nullptr);
  return node::Start(n, argv.data());
}
