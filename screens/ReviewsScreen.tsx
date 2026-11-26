import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useState } from "react";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import type { RootStackParamList } from "../App";
import { patchJson } from "../api/client";
import type { Review } from "../api/types";
import ErrorView from "../components/ErrorView";
import { useAuth } from "../context/AuthContext";
import useFetch from "../hooks/useFetch";

type Props = NativeStackScreenProps<RootStackParamList, "Reviews">;

export default function ReviewsScreen({ navigation }: Props) {
    const { user } = useAuth();
    const author = user ?? "гость";
    const { data, loading, error, reload } = useFetch<Review[]>(`/reviews?author=${encodeURIComponent(author)}`);
    const [editing, setEditing] = useState<Review | null>(null);
    const [rating, setRating] = useState("");
    const [text, setText] = useState("");
    const [saveError, setSaveError] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);

    function startEditing(review: Review) {
        setEditing(review);
        setRating(String(review.rating));
        setText(review.text);
        setSaveError(null);
    }

    async function saveReview() {
        if (!editing) return;
        if (!/^[1-5]$/.test(rating.trim()) || text.trim().length < 3 || text.trim().length > 500) {
            setSaveError("Укажите оценку от 1 до 5 и отзыв длиной от 3 до 500 символов");
            return;
        }

        setSaving(true);
        setSaveError(null);
        try {
            await patchJson<Review>(`/reviews/${editing.id}`, {
                author,
                rating: Number(rating.trim()),
                text: text.trim(),
                originalRating: editing.rating,
                originalText: editing.text,
            });
            setEditing(null);
            reload();
        } catch (err) {
            setSaveError(err instanceof Error ? err.message : "Не удалось сохранить отзыв");
        } finally {
            setSaving(false);
        }
    }

    return (
        <View style={styles.screen}>
            <View style={styles.header}>
                <Pressable accessibilityRole="button" onPress={() => navigation.goBack()}>
                    <Text style={styles.back}>← Назад</Text>
                </Pressable>
                <Text style={styles.heading}>Мои отзывы</Text>
                <Text style={styles.description}>Ваши впечатления о посещённых местах</Text>
            </View>
            {loading ? (
                <ActivityIndicator size="large" color="#4C6FFF" style={{ marginTop: 32 }} />
            ) : error ? (
                <ErrorView message={error} onRetry={reload} />
            ) : (
                <FlatList
                    data={data ?? []}
                    keyExtractor={(item) => String(item.id)}
                    contentContainerStyle={styles.list}
                    ListEmptyComponent={<Text style={styles.empty}>Вы ещё не оставили ни одного отзыва</Text>}
                    renderItem={({ item }) => (
                        <View style={styles.card}>
                            <View style={styles.cardHeader}>
                                <Text style={styles.place}>{item.placeTitle}</Text>
                                <Text style={styles.rating}>★ {item.rating}</Text>
                            </View>
                            {editing?.id === item.id ? (
                                <View style={styles.editor}>
                                    <Text style={styles.label}>Оценка от 1 до 5</Text>
                                    <TextInput accessibilityLabel="Изменить оценку" keyboardType="number-pad" value={rating}
                                               onChangeText={setRating} style={styles.ratingInput} />
                                    <Text style={styles.label}>Ваш отзыв</Text>
                                    <TextInput accessibilityLabel="Изменить отзыв" multiline value={text}
                                               onChangeText={setText} style={styles.textInput} />
                                    {saveError ? <Text style={styles.error}>{saveError}</Text> : null}
                                    <View style={styles.actions}>
                                        <Pressable accessibilityRole="button" disabled={saving} onPress={saveReview} style={styles.saveButton}>
                                            <Text style={styles.saveText}>{saving ? "Сохраняем…" : "Сохранить"}</Text>
                                        </Pressable>
                                        <Pressable accessibilityRole="button" disabled={saving} onPress={() => setEditing(null)}>
                                            <Text style={styles.editText}>Отмена</Text>
                                        </Pressable>
                                    </View>
                                </View>
                            ) : (
                                <>
                                    <Text style={styles.text}>{item.text}</Text>
                                    <View style={styles.cardFooter}>
                                        <Text style={styles.date}>{new Date(item.createdAt).toLocaleDateString("ru-RU")}</Text>
                                        <Pressable accessibilityRole="button" onPress={() => startEditing(item)}>
                                            <Text style={styles.editText}>Редактировать</Text>
                                        </Pressable>
                                    </View>
                                </>
                            )}
                        </View>
                    )}
                />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    screen: {
        flex: 1,
        backgroundColor: "#F2F4F8",
    },
    header: {
        paddingHorizontal: 24,
        paddingTop: 24,
    },
    back: {
        color: "#4C6FFF",
        fontSize: 14,
    },
    heading: {
        marginTop: 24,
        color: "#14181F",
        fontSize: 24,
        fontWeight: "600",
    },
    description: {
        marginTop: 8,
        color: "#5A6472",
        fontSize: 14,
    },
    list: {
        padding: 24,
        gap: 12,
    },
    empty: {
        color: "#5A6472",
        fontSize: 14,
        textAlign: "center",
    },
    card: {
        padding: 16,
        borderRadius: 16,
        backgroundColor: "#FFFFFF",
        gap: 10,
    },
    cardHeader: {
        flexDirection: "row",
        justifyContent: "space-between",
        gap: 12,
    },
    place: {
        flex: 1,
        color: "#14181F",
        fontSize: 16,
        fontWeight: "600",
    },
    rating: {
        color: "#A36A00",
        fontSize: 15,
        fontWeight: "600",
    },
    text: {
        color: "#14181F",
        fontSize: 14,
        lineHeight: 20,
    },
    cardFooter: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
    },
    date: {
        color: "#5A6472",
        fontSize: 12,
    },
    editText: {
        color: "#4C6FFF",
        fontSize: 14,
        fontWeight: "600",
    },
    editor: {
        gap: 10,
        paddingTop: 4,
    },
    label: {
        color: "#5A6472",
        fontSize: 13,
        fontWeight: "600",
    },
    ratingInput: {
        width: 72,
        minHeight: 44,
        borderWidth: 1,
        borderColor: "#D5DAE2",
        borderRadius: 12,
        paddingHorizontal: 12,
        color: "#14181F",
    },
    textInput: {
        minHeight: 88,
        borderWidth: 1,
        borderColor: "#D5DAE2",
        borderRadius: 12,
        padding: 12,
        color: "#14181F",
        textAlignVertical: "top",
    },
    actions: {
        flexDirection: "row",
        alignItems: "center",
        gap: 20,
    },
    saveButton: {
        backgroundColor: "#4C6FFF",
        borderRadius: 12,
        paddingHorizontal: 16,
        paddingVertical: 10,
    },
    saveText: {
        color: "#FFFFFF",
        fontSize: 14,
        fontWeight: "600",
    },
    error: {
        color: "#C03939",
        fontSize: 14,
    },
});
