import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { askLegalQuestion, type LegalAnswer, type LegalSource } from "../src/legal-engine";
import { colors, spacing } from "../src/theme";

const suggestions = [
  "Que normas regulam o registo criminal?",
  "Quais são os requisitos para o registo de nascimento?",
  "O que estabelece a Constituição da República de Angola?",
  "Que lei regula as relações jurídico-laborais?",
];

export default function HomeScreen() {
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<LegalAnswer | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [expandedSource, setExpandedSource] = useState<number | null>(null);

  async function submit(question = query) {
    const value = question.trim();
    if (!value || loading) return;
    setQuery(value);
    setLoading(true);
    setError("");
    setResult(null);
    setExpandedSource(null);
    try {
      const response = await askLegalQuestion(value);
      setResult(response);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível efectuar a consulta.");
    } finally {
      setLoading(false);
    }
  }

  function newConsultation() {
    setQuery("");
    setResult(null);
    setError("");
    setExpandedSource(null);
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={styles.header}>
          <View style={styles.brandMark}><Text style={styles.brandScale}>⚖</Text></View>
          <View style={styles.brandText}>
            <Text style={styles.wordmark}>DECRETO</Text>
            <Text style={styles.tagline}>DIREITO ANGOLANO</Text>
          </View>
          <Pressable accessibilityRole="button" onPress={newConsultation} style={styles.newButton}>
            <Text style={styles.newButtonText}>+ Nova</Text>
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.hero}>
            <Text style={styles.eyebrow}>PLATAFORMA JURÍDICA DE ANGOLA</Text>
            <Text style={styles.heading}>Como posso ajudar na sua pesquisa jurídica?</Text>
            <Text style={styles.subtitle}>Pesquise diplomas, artigos e matérias do ordenamento jurídico angolano num único lugar.</Text>
          </View>

          <View style={styles.searchCard}>
            <Text style={styles.label}>A SUA QUESTÃO JURÍDICA</Text>
            <TextInput
              accessibilityLabel="Escreva a sua consulta jurídica"
              multiline
              maxLength={500}
              onChangeText={(value) => { setQuery(value); setError(""); }}
              placeholder="Pergunte sobre uma lei, um diploma ou um artigo..."
              placeholderTextColor={colors.muted}
              style={styles.textarea}
              textAlignVertical="top"
              value={query}
            />
            <View style={styles.searchFooter}>
              <Text style={styles.counter}>{query.length}/500</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ disabled: !query.trim() || loading }}
                disabled={!query.trim() || loading}
                onPress={() => submit()}
                style={[styles.submit, (!query.trim() || loading) && styles.submitDisabled]}
              >
                {loading ? <ActivityIndicator color={colors.white} /> : <Text style={styles.submitText}>Pesquisar  →</Text>}
              </Pressable>
            </View>
          </View>

          {!result && !error && !loading && (
            <View style={styles.suggestions}>
              <Text style={styles.sectionTitle}>PERGUNTAS FREQUENTES</Text>
              {suggestions.map((item) => (
                <Pressable key={item} onPress={() => submit(item)} style={styles.suggestion}>
                  <Text style={styles.suggestionText}>{item}</Text>
                  <Text style={styles.suggestionArrow}>›</Text>
                </Pressable>
              ))}
            </View>
          )}

          {loading && (
            <View style={styles.statusCard}>
              <ActivityIndicator color={colors.gold} size="large" />
              <Text style={styles.statusTitle}>A pesquisar o corpus jurídico…</Text>
              <Text style={styles.statusText}>A consultar documentos e a preparar a resposta.</Text>
            </View>
          )}

          {!!error && (
            <View style={styles.errorCard}>
              <Text style={styles.errorTitle}>Não foi possível concluir a consulta</Text>
              <Text style={styles.errorText}>{error}</Text>
              <Pressable onPress={() => submit()} style={styles.retry}><Text style={styles.retryText}>Tentar novamente</Text></Pressable>
            </View>
          )}

          {result && (
            <View style={styles.resultCard}>
              <Text style={styles.sectionTitle}>RESPOSTA JURÍDICA</Text>
              <Text style={styles.answer}>{result.answer}</Text>
              <View style={styles.resultMeta}>
                <Text style={styles.metaText}>{result.sourceCount} fonte(s) recuperada(s)</Text>
                <Text style={styles.metaText}>{result.aiInvoked ? "Síntese por IA" : "Pesquisa documental"}</Text>
              </View>
              {result.sources.length > 0 && (
                <View style={styles.sources}>
                  <Text style={styles.sectionTitle}>FONTES DOCUMENTAIS</Text>
                  {result.sources.map((source, index) => (
                    <SourceCard
                      key={source.url || source.reference || String(index)}
                      source={source}
                      expanded={expandedSource === index}
                      onToggle={() => setExpandedSource(expandedSource === index ? null : index)}
                    />
                  ))}
                </View>
              )}
              <Text style={styles.disclaimer}>Confirme sempre a versão e a publicação do diploma na respectiva fonte oficial antes de o utilizar profissionalmente.</Text>
              <Pressable onPress={newConsultation} style={styles.secondaryButton}><Text style={styles.secondaryButtonText}>Nova consulta</Text></Pressable>
            </View>
          )}
          <Text style={styles.footerNote}>DECRETO · Legislação e conhecimento jurídico de Angola</Text>
        </ScrollView>
        <View style={styles.bottomBand} />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function SourceCard({ source, expanded, onToggle }: { source: LegalSource; expanded: boolean; onToggle: () => void }) {
  return (
    <View style={styles.sourceCard}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded }} onPress={onToggle} style={styles.sourceHeader}>
        <View style={styles.sourceCopy}>
          <Text style={styles.sourceTitle}>{[source.reference, source.diploma].filter(Boolean).join(" · ") || "Fonte documental"}</Text>
          {!!source.title && <Text style={styles.sourceSubtitle}>{source.title}</Text>}
          {!!source.provision && <Text style={styles.sourceMeta}>{source.provision}{source.heading ? " — " + source.heading : ""}</Text>}
          {!!source.legal_status && <Text style={styles.sourceMeta}>Estado: {source.legal_status}</Text>}
        </View>
        <Text style={styles.expandIcon}>{expanded ? "−" : "+"}</Text>
      </Pressable>
      {expanded && (
        <View style={styles.sourceDetails}>
          {!!source.text && <Text style={styles.sourceBody}>{source.text}</Text>}
          {!!source.official_source && <Text style={styles.sourceMeta}>{source.official_source}</Text>}
          {!!source.url && (
            <Pressable onPress={() => Linking.openURL(source.url!).catch(() => undefined)}>
              <Text style={styles.sourceLink}>Abrir fonte documental ↗</Text>
            </Pressable>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.cream },
  flex: { flex: 1 },
  header: { minHeight: 76, paddingHorizontal: spacing.lg, flexDirection: "row", alignItems: "center", backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.border },
  brandMark: { width: 46, height: 46, borderRadius: 12, backgroundColor: colors.burgundy, alignItems: "center", justifyContent: "center", borderBottomWidth: 3, borderBottomColor: colors.gold },
  brandScale: { color: colors.gold, fontSize: 27 },
  brandText: { marginLeft: 11, flex: 1 },
  wordmark: { color: colors.burgundy, fontSize: 20, fontWeight: "900", letterSpacing: 1.2 },
  tagline: { color: colors.brown, fontSize: 8, fontWeight: "700", letterSpacing: 2 },
  newButton: { borderWidth: 1, borderColor: colors.gold, borderRadius: 9, paddingHorizontal: 13, paddingVertical: 9 },
  newButtonText: { color: colors.burgundy, fontWeight: "700", fontSize: 12 },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },
  hero: { alignItems: "center", paddingTop: spacing.lg, paddingBottom: spacing.lg },
  eyebrow: { color: colors.gold, fontWeight: "800", letterSpacing: 1.5, fontSize: 10, textAlign: "center" },
  heading: { color: colors.burgundy, fontSize: 29, lineHeight: 36, textAlign: "center", fontWeight: "800", marginTop: spacing.md },
  subtitle: { color: colors.muted, fontSize: 14, lineHeight: 22, textAlign: "center", marginTop: spacing.sm },
  searchCard: { backgroundColor: colors.white, borderRadius: 16, borderWidth: 1, borderColor: colors.border, padding: spacing.md, shadowColor: colors.brown, shadowOpacity: 0.05, shadowRadius: 12, elevation: 2 },
  label: { color: colors.brown, fontSize: 10, fontWeight: "800", letterSpacing: 1.2, marginBottom: 10 },
  textarea: { minHeight: 104, fontSize: 15, lineHeight: 22, color: colors.brown, padding: 0 },
  searchFooter: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 12, marginTop: 10 },
  counter: { color: colors.muted, fontSize: 11 },
  submit: { backgroundColor: colors.burgundy, paddingVertical: 13, paddingHorizontal: 18, borderRadius: 10, borderBottomWidth: 3, borderBottomColor: colors.gold, minWidth: 128, alignItems: "center" },
  submitDisabled: { opacity: 0.45 },
  submitText: { color: colors.white, fontWeight: "800", fontSize: 13 },
  suggestions: { marginTop: spacing.xl },
  sectionTitle: { color: colors.gold, fontSize: 10, letterSpacing: 1.3, fontWeight: "900", marginBottom: 12 },
  suggestion: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border, borderRadius: 11, paddingVertical: 14, paddingHorizontal: 14, marginBottom: 8, flexDirection: "row", alignItems: "center" },
  suggestionText: { flex: 1, color: colors.brown, fontSize: 13, lineHeight: 19 },
  suggestionArrow: { color: colors.gold, fontSize: 25, marginLeft: 8 },
  statusCard: { marginTop: spacing.lg, backgroundColor: colors.white, borderRadius: 14, padding: spacing.lg, alignItems: "center", borderWidth: 1, borderColor: colors.border },
  statusTitle: { color: colors.burgundy, fontWeight: "800", marginTop: 12 },
  statusText: { color: colors.muted, fontSize: 12, marginTop: 5, textAlign: "center" },
  errorCard: { marginTop: spacing.lg, backgroundColor: "#FFF7F5", borderWidth: 1, borderColor: "#D9AAA2", borderRadius: 13, padding: spacing.md },
  errorTitle: { color: colors.burgundy, fontWeight: "800", marginBottom: 7 },
  errorText: { color: colors.brown, fontSize: 13, lineHeight: 20 },
  retry: { marginTop: 13, alignSelf: "flex-start" },
  retryText: { color: colors.burgundy, fontWeight: "800" },
  resultCard: { marginTop: spacing.lg, backgroundColor: colors.white, borderRadius: 15, borderWidth: 1, borderColor: colors.border, padding: spacing.md },
  answer: { color: colors.brown, fontSize: 14, lineHeight: 24 },
  resultMeta: { borderTopWidth: 1, borderTopColor: colors.border, marginTop: 16, paddingTop: 12, flexDirection: "row", justifyContent: "space-between", flexWrap: "wrap", gap: 8 },
  metaText: { color: colors.muted, fontSize: 10 },
  sources: { marginTop: 20 },
  sourceCard: { borderWidth: 1, borderColor: colors.border, borderRadius: 10, marginBottom: 8, overflow: "hidden" },
  sourceHeader: { padding: 12, flexDirection: "row", alignItems: "flex-start" },
  sourceCopy: { flex: 1 },
  sourceTitle: { color: colors.burgundy, fontWeight: "800", fontSize: 12, lineHeight: 18 },
  sourceSubtitle: { color: colors.brown, fontSize: 12, lineHeight: 18, marginTop: 4 },
  sourceMeta: { color: colors.muted, fontSize: 10, lineHeight: 16, marginTop: 4 },
  expandIcon: { color: colors.gold, fontSize: 22, fontWeight: "700", marginLeft: 10 },
  sourceDetails: { borderTopWidth: 1, borderTopColor: colors.border, padding: 12, backgroundColor: "#FFFCF8" },
  sourceBody: { color: colors.brown, fontSize: 12, lineHeight: 20, marginBottom: 10 },
  sourceLink: { color: colors.burgundy, fontSize: 12, fontWeight: "800", textDecorationLine: "underline", marginTop: 10 },
  disclaimer: { color: colors.muted, fontSize: 10, lineHeight: 16, marginTop: 18 },
  secondaryButton: { borderWidth: 1, borderColor: colors.gold, borderRadius: 10, padding: 13, alignItems: "center", marginTop: 16 },
  secondaryButtonText: { color: colors.burgundy, fontWeight: "800" },
  footerNote: { color: colors.muted, fontSize: 10, textAlign: "center", marginTop: spacing.xl, lineHeight: 16 },
  bottomBand: { height: 7, backgroundColor: colors.burgundy, borderTopWidth: 2, borderTopColor: colors.gold },
});
