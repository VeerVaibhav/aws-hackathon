import React, { useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Product } from '../store/useStore';

interface ProductGridCardProps {
  product: Product;
  onUpdate: (updates: Partial<Omit<Product, 'id'>>) => void;
  onDelete: () => void;
  onEnrich: () => void;
}

export default function ProductGridCard({ product, onUpdate, onDelete, onEnrich }: ProductGridCardProps) {
  const [editing, setEditing] = useState(false);

  if (!editing) {
    return (
      <View style={[styles.card, product.isEnriching && styles.cardEnriching]}>
        <View style={styles.header}>
          <Text style={styles.name} numberOfLines={1}>{product.name || 'Unnamed'}</Text>
          <View style={styles.qtyBadge}>
            <Text style={styles.qtyText}>x{product.quantity}</Text>
          </View>
        </View>

        <Text style={styles.brand} numberOfLines={1}>{product.brand || 'No Brand'}</Text>
        <Text style={styles.category} numberOfLines={1}>{product.category}</Text>

        <View style={styles.priceContainer}>
          {product.isEnriching ? (
            <ActivityIndicator size="small" color="#00c97a" />
          ) : (
            <Text style={styles.price}>{product.price ? `₹${product.price.replace('₹', '')}` : '—'}</Text>
          )}
        </View>

        <View style={styles.specsContainer}>
          {product.isEnriching ? (
            <ActivityIndicator size="small" color="#00c97a" />
          ) : (
            <Text style={styles.specs} numberOfLines={2}>{product.specs || 'No specs available'}</Text>
          )}
        </View>

        <View style={styles.actionsRow}>
          <TouchableOpacity style={styles.enrichBtn} onPress={onEnrich}>
            <Text style={styles.enrichBtnText}>↻ Enrich</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.editBtn} onPress={() => setEditing(true)}>
            <Text style={styles.editBtnText}>✎</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.deleteBtn} onPress={onDelete}>
            <Text style={styles.deleteBtnText}>✕</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // Editing mode
  return (
    <View style={[styles.card, styles.cardEditing]}>
      <TextInput
        style={styles.input}
        value={product.name}
        placeholder="Name"
        placeholderTextColor="#555"
        onChangeText={(v) => onUpdate({ name: v })}
        autoFocus
      />
      <View style={styles.rowInputs}>
        <TextInput
          style={[styles.input, { flex: 1, marginRight: 8 }]}
          value={product.brand}
          placeholder="Brand"
          placeholderTextColor="#555"
          onChangeText={(v) => onUpdate({ brand: v })}
        />
        <TextInput
          style={[styles.input, { width: 40, textAlign: 'center' }]}
          value={String(product.quantity)}
          placeholder="1"
          placeholderTextColor="#555"
          keyboardType="numeric"
          onChangeText={(v) => onUpdate({ quantity: v })}
        />
      </View>
      <View style={styles.rowInputs}>
        <TextInput
          style={[styles.input, { flex: 1, marginRight: 8 }]}
          value={product.category}
          placeholder="Category"
          placeholderTextColor="#555"
          onChangeText={(v) => onUpdate({ category: v })}
        />
        <TextInput
          style={[styles.input, { width: 70 }]}
          value={product.price}
          placeholder="Price"
          placeholderTextColor="#555"
          keyboardType="decimal-pad"
          onChangeText={(v) => onUpdate({ price: v })}
        />
      </View>
      <TextInput
        style={[styles.input, { height: 40 }]}
        value={product.specs}
        placeholder="Specs"
        placeholderTextColor="#555"
        multiline
        onChangeText={(v) => onUpdate({ specs: v })}
      />

      <View style={styles.actionsRow}>
        <TouchableOpacity style={[styles.doneBtn, { flex: 1 }]} onPress={() => setEditing(false)}>
          <Text style={styles.doneBtnText}>✓ Done</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#161616',
    borderRadius: 12,
    padding: 12,
    margin: 6,
    borderWidth: 1,
    borderColor: '#222',
    width: '46%', // To fit 2 per row
  },
  cardEnriching: {
    borderColor: '#00c97a55',
    backgroundColor: '#0d1a12',
  },
  cardEditing: {
    backgroundColor: '#0f1520',
    borderColor: '#2a4a7a',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 4,
  },
  name: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
    flex: 1,
    marginRight: 8,
  },
  qtyBadge: {
    backgroundColor: '#2a2a2a',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  qtyText: {
    color: '#aaa',
    fontSize: 10,
    fontWeight: '800',
  },
  brand: {
    color: '#888',
    fontSize: 12,
    marginBottom: 2,
  },
  category: {
    color: '#555',
    fontSize: 10,
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  priceContainer: {
    height: 24,
    justifyContent: 'center',
    marginBottom: 4,
  },
  price: {
    color: '#00c97a',
    fontSize: 16,
    fontWeight: '800',
  },
  specsContainer: {
    height: 32,
    justifyContent: 'center',
    marginBottom: 12,
  },
  specs: {
    color: '#777',
    fontSize: 11,
    lineHeight: 14,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    marginTop: 'auto',
  },
  enrichBtn: {
    flex: 1,
    backgroundColor: '#1a1a4a',
    paddingVertical: 6,
    borderRadius: 6,
    alignItems: 'center',
  },
  enrichBtnText: {
    color: '#a080ff',
    fontSize: 11,
    fontWeight: '700',
  },
  editBtn: {
    width: 28,
    height: 28,
    backgroundColor: '#1a2a4a',
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editBtnText: {
    color: '#4a9eff',
    fontSize: 12,
    fontWeight: '700',
  },
  deleteBtn: {
    width: 28,
    height: 28,
    backgroundColor: '#1e0a0a',
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteBtnText: {
    color: '#e53935',
    fontSize: 10,
    fontWeight: '700',
  },
  input: {
    color: '#fff',
    backgroundColor: '#0d1520',
    borderWidth: 1,
    borderColor: '#1a2a4a',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 6,
    fontSize: 12,
    marginBottom: 8,
  },
  rowInputs: {
    flexDirection: 'row',
  },
  doneBtn: {
    backgroundColor: '#0b2e1a',
    paddingVertical: 8,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneBtnText: {
    color: '#00c97a',
    fontSize: 12,
    fontWeight: '800',
  },
});
