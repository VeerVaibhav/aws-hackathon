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

interface ProductDarkCardProps {
  product: Product;
  onUpdate: (updates: Partial<Omit<Product, 'id'>>) => void;
  onDelete: () => void;
  onEnrich: () => void;
}

export default function ProductDarkCard({ product, onUpdate, onDelete, onEnrich }: ProductDarkCardProps) {
  const [editing, setEditing] = useState(false);

  if (!editing) {
    return (
      <View style={[styles.card, product.isEnriching && styles.cardEnriching]}>
        {/* Glow Effects */}
        <View style={styles.glowTop} />
        <View style={styles.glowBottom} />

        <View style={styles.content}>
          <View style={styles.topRow}>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{product.category || 'GENERAL'}</Text>
            </View>
            <View style={styles.qtyBadge}>
              <Text style={styles.qtyText}>Qty: {product.quantity}</Text>
            </View>
          </View>

          <Text style={styles.name} numberOfLines={1}>{product.name || 'Unnamed Product'}</Text>
          <Text style={styles.brand} numberOfLines={1}>{product.brand || 'No Brand Specified'}</Text>

          <View style={styles.detailsRow}>
            <View style={styles.priceContainer}>
              {product.isEnriching ? (
                <ActivityIndicator size="small" color="#00ffcc" />
              ) : (
                <Text style={styles.price}>{product.price ? `₹${product.price.replace('₹', '')}` : 'Unpriced'}</Text>
              )}
            </View>
            <View style={styles.specsContainer}>
              {product.isEnriching ? (
                <ActivityIndicator size="small" color="#00ffcc" />
              ) : (
                <Text style={styles.specs} numberOfLines={1}>{product.specs || 'No specification data'}</Text>
              )}
            </View>
          </View>

          {/* Action Footer */}
          <View style={styles.footer}>
            <TouchableOpacity style={styles.enrichBtn} onPress={onEnrich} activeOpacity={0.7}>
              <Text style={styles.enrichBtnText}>⟳ ENRICH DATA</Text>
            </TouchableOpacity>
            
            <View style={styles.rightActions}>
              <TouchableOpacity style={styles.iconBtn} onPress={() => setEditing(true)} activeOpacity={0.7}>
                <Text style={styles.editIcon}>✎</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.iconBtn, styles.deleteBtn]} onPress={onDelete} activeOpacity={0.7}>
                <Text style={styles.deleteIcon}>✕</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>
    );
  }

  // Editing mode
  return (
    <View style={[styles.card, styles.cardEditing]}>
      <Text style={styles.editTitle}>EDITING PRODUCT</Text>
      
      <TextInput
        style={styles.input}
        value={product.name}
        placeholder="Product Name"
        placeholderTextColor="#666"
        onChangeText={(v) => onUpdate({ name: v })}
        autoFocus
      />
      
      <View style={styles.rowInputs}>
        <TextInput
          style={[styles.input, { flex: 2, marginRight: 10 }]}
          value={product.brand}
          placeholder="Brand"
          placeholderTextColor="#666"
          onChangeText={(v) => onUpdate({ brand: v })}
        />
        <TextInput
          style={[styles.input, { flex: 1, textAlign: 'center' }]}
          value={String(product.quantity)}
          placeholder="Qty"
          placeholderTextColor="#666"
          keyboardType="numeric"
          onChangeText={(v) => onUpdate({ quantity: v })}
        />
      </View>
      
      <View style={styles.rowInputs}>
        <TextInput
          style={[styles.input, { flex: 1, marginRight: 10 }]}
          value={product.category}
          placeholder="Category"
          placeholderTextColor="#666"
          onChangeText={(v) => onUpdate({ category: v })}
        />
        <TextInput
          style={[styles.input, { flex: 1 }]}
          value={product.price}
          placeholder="Price (₹)"
          placeholderTextColor="#666"
          keyboardType="decimal-pad"
          onChangeText={(v) => onUpdate({ price: v })}
        />
      </View>
      
      <TextInput
        style={[styles.input, { height: 60 }]}
        value={product.specs}
        placeholder="Specifications"
        placeholderTextColor="#666"
        multiline
        onChangeText={(v) => onUpdate({ specs: v })}
      />

      <TouchableOpacity style={styles.doneBtn} onPress={() => setEditing(false)} activeOpacity={0.8}>
        <Text style={styles.doneBtnText}>SAVE CHANGES</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 12,
    marginVertical: 8,
    borderRadius: 20,
    backgroundColor: '#0a0a0a',
    borderWidth: 1,
    borderColor: '#1f1f1f',
    overflow: 'hidden',
    position: 'relative',
  },
  cardEnriching: {
    borderColor: '#00ffcc55',
  },
  cardEditing: {
    borderColor: '#3a5a9a',
    backgroundColor: '#050a14',
    padding: 16,
  },
  glowTop: {
    position: 'absolute',
    top: -20,
    left: '20%',
    right: '20%',
    height: 40,
    backgroundColor: '#204040',
    opacity: 0.3,
    borderRadius: 100,
    transform: [{ scaleX: 2 }],
  },
  glowBottom: {
    position: 'absolute',
    bottom: -20,
    left: '20%',
    right: '20%',
    height: 40,
    backgroundColor: '#301030',
    opacity: 0.2,
    borderRadius: 100,
    transform: [{ scaleX: 2 }],
  },
  content: {
    padding: 16,
    zIndex: 1,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  badge: {
    backgroundColor: '#1f1f1f',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 100,
    borderWidth: 1,
    borderColor: '#333',
  },
  badgeText: {
    color: '#aaa',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  qtyBadge: {
    backgroundColor: '#00ffcc15',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 100,
    borderWidth: 1,
    borderColor: '#00ffcc30',
  },
  qtyText: {
    color: '#00ffcc',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  name: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.5,
    marginBottom: 4,
  },
  brand: {
    color: '#666',
    fontSize: 13,
    fontWeight: '500',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 16,
  },
  detailsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#1f1f1f',
  },
  priceContainer: {
    flex: 1,
  },
  price: {
    color: '#fff',
    fontSize: 24,
    fontWeight: '900',
  },
  specsContainer: {
    flex: 2,
    alignItems: 'flex-end',
  },
  specs: {
    color: '#888',
    fontSize: 12,
    fontWeight: '400',
    textAlign: 'right',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  enrichBtn: {
    backgroundColor: '#1a1a2a',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2a2a4a',
  },
  enrichBtnText: {
    color: '#a080ff',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
  },
  rightActions: {
    flexDirection: 'row',
    gap: 8,
  },
  iconBtn: {
    width: 36,
    height: 36,
    backgroundColor: '#161616',
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#262626',
  },
  editIcon: {
    color: '#4a9eff',
    fontSize: 14,
  },
  deleteBtn: {
    backgroundColor: '#2a0a0a',
    borderColor: '#3a1a1a',
  },
  deleteIcon: {
    color: '#ff4444',
    fontSize: 14,
    fontWeight: '700',
  },
  
  // Edit Mode Styles
  editTitle: {
    color: '#4a9eff',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.5,
    marginBottom: 12,
  },
  input: {
    backgroundColor: '#0a0f18',
    borderWidth: 1,
    borderColor: '#1a2a4a',
    borderRadius: 12,
    color: '#fff',
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 14,
    marginBottom: 10,
  },
  rowInputs: {
    flexDirection: 'row',
  },
  doneBtn: {
    backgroundColor: '#00ffcc',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  doneBtnText: {
    color: '#000',
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 1,
  },
});
