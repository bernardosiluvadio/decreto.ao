import { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors, spacing } from "../src/theme";

type Tab = "login" | "register";

export default function WelcomeScreen() {
  const [tab, setTab] = useState<Tab>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  function submit() {
    if (!email.trim() || !password) {
      Alert.alert("Dados em falta", "Introduza o e-mail e a palavra-passe.");
      return;
    }
    Alert.alert(
      "Autenticação por integrar",
      "O ecrã está preparado. A ligação ao serviço de autenticação existente será configurada após validar o contrato da API do DECRETO."
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.topBand}>
            <View style={styles.topCurve} />
          </View>

          <View style={styles.brand}>
            <View style={styles.emblem}>
              <Text style={styles.emblemDocument}>▤</Text>
              <Text style={styles.emblemScale}>⚖</Text>
            </View>
            <Text style={styles.wordmark}>DECRETO</Text>
            <View style={styles.signatureRow}>
              <View style={styles.rule} />
              <Text style={styles.signature}>DIREITO ANGOLANO</Text>
              <View style={styles.rule} />
            </View>
          </View>

          <Text style={styles.welcome}>
            {tab === "login" ? "Bem-vindo de volta" : "Criar conta"}
          </Text>
          <Text style={styles.subtitle}>
            Toda a legislação de Angola na palma da mão.
          </Text>

          <View style={styles.tabs}>
            <Pressable
              accessibilityRole="tab"
              accessibilityState={{ selected: tab === "login" }}
              onPress={() => setTab("login")}
              style={[styles.tab, tab === "login" && styles.activeTab]}
            >
              <Text style={[styles.tabText, tab === "login" && styles.activeTabText]}>
                Entrar
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="tab"
              accessibilityState={{ selected: tab === "register" }}
              onPress={() => setTab("register")}
              style={[styles.tab, tab === "register" && styles.activeTab]}
            >
              <Text style={[styles.tabText, tab === "register" && styles.activeTabText]}>
                Criar conta
              </Text>
            </Pressable>
          </View>

          <Text style={styles.label}>E-MAIL</Text>
          <TextInput
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            onChangeText={setEmail}
            placeholder="nome@exemplo.ao"
            placeholderTextColor={colors.muted}
            style={styles.input}
            value={email}
          />

          <Text style={styles.label}>PALAVRA-PASSE</Text>
          <TextInput
            autoCapitalize="none"
            autoComplete={tab === "login" ? "current-password" : "new-password"}
            onChangeText={setPassword}
            placeholder="Introduza a palavra-passe"
            placeholderTextColor={colors.muted}
            secureTextEntry
            style={styles.input}
            value={password}
          />

          <Pressable accessibilityRole="button" onPress={submit} style={styles.submit}>
            <Text style={styles.submitText}>
              {tab === "login" ? "Entrar" : "Criar conta"} →
            </Text>
          </Pressable>

          <Text style={styles.integrationNote}>
            Pesquisa jurídica • Leis e diplomas • Diário da República
          </Text>
        </ScrollView>
        <View style={styles.bottomBand} />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.cream },
  flex: { flex: 1 },
  content: {
    flexGrow: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
  },
  topBand: {
    height: 14,
    marginHorizontal: -spacing.lg,
    marginTop: -spacing.md,
    marginBottom: spacing.lg,
    backgroundColor: colors.burgundy,
    borderBottomWidth: 3,
    borderBottomColor: colors.gold,
  },
  topCurve: {
    height: 10,
    backgroundColor: colors.cream,
    borderBottomLeftRadius: 40,
    borderBottomRightRadius: 40,
  },
  brand: { alignItems: "center", marginBottom: spacing.lg },
  emblem: {
    width: 106,
    height: 92,
    borderWidth: 3,
    borderColor: colors.burgundy,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.sm,
    backgroundColor: colors.input,
  },
  emblemDocument: {
    color: colors.burgundy,
    fontSize: 42,
    lineHeight: 46,
    fontWeight: "700",
  },
  emblemScale: {
    color: colors.gold,
    fontSize: 34,
    marginTop: -24,
    backgroundColor: colors.input,
  },
  wordmark: {
    color: colors.burgundy,
    fontSize: 43,
    fontWeight: "900",
    letterSpacing: 1.5,
    fontFamily: Platform.select({ ios: "Georgia", android: "serif" }),
  },
  signatureRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    marginTop: 2,
  },
  rule: { height: 2, width: 28, backgroundColor: colors.gold },
  signature: {
    color: colors.brown,
    fontSize: 11,
    letterSpacing: 3,
    fontWeight: "700",
  },
  welcome: {
    color: colors.burgundy,
    textAlign: "center",
    fontSize: 27,
    fontWeight: "700",
    fontFamily: Platform.select({ ios: "Georgia", android: "serif" }),
    marginTop: spacing.sm,
  },
  subtitle: {
    color: colors.muted,
    textAlign: "center",
    fontSize: 15,
    marginTop: spacing.sm,
    marginBottom: spacing.lg,
  },
  tabs: {
    flexDirection: "row",
    backgroundColor: "#EDE2D1",
    borderRadius: 12,
    padding: 4,
    marginBottom: spacing.lg,
  },
  tab: { flex: 1, alignItems: "center", paddingVertical: 12, borderRadius: 9 },
  activeTab: { backgroundColor: colors.burgundy },
  tabText: { color: colors.brown, fontWeight: "600" },
  activeTabText: { color: colors.white },
  label: {
    color: colors.brown,
    fontSize: 11,
    letterSpacing: 1.3,
    fontWeight: "700",
    marginBottom: 7,
    marginTop: spacing.sm,
  },
  input: {
    minHeight: 54,
    borderWidth: 1,
    borderColor: colors.gold,
    borderRadius: 12,
    backgroundColor: colors.input,
    paddingHorizontal: 16,
    color: colors.brown,
    fontSize: 16,
  },
  submit: {
    marginTop: spacing.lg,
    minHeight: 56,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.burgundy,
    borderBottomWidth: 3,
    borderBottomColor: colors.gold,
  },
  submitText: { color: colors.white, fontSize: 17, fontWeight: "700" },
  integrationNote: {
    color: colors.muted,
    textAlign: "center",
    fontSize: 12,
    lineHeight: 19,
    marginTop: spacing.xl,
  },
  bottomBand: {
    height: 8,
    backgroundColor: colors.burgundy,
    borderTopWidth: 2,
    borderTopColor: colors.gold,
  },
});
